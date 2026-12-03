import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { products, snapshot, stores } from '../src/data/index.ts';
import { rankOffers } from '../src/lib/compare.ts';
import { HIDDEN, maskPersonalData } from '../src/lib/privacy.ts';
import { listCatalog, runTool, spokenName, TOOL_NAMES, type Catalog, type SyncToolName } from '../src/lib/voiceTools.ts';

const catalog: Catalog = { products, stores, capturedAt: snapshot.capturedAt };
const first = products[0];
const firstOffers = rankOffers(first, stores);

function call(name: SyncToolName, params: unknown) {
  const outcome = runTool(name, catalog, params);
  return { data: JSON.parse(outcome.result) as Record<string, unknown>, effect: outcome.effect };
}

describe('herramientas de la asistente', () => {
  it('son 8, con los nombres configurados en el agente; solo dos tocan una compra, y con el permiso de la familia', () => {
    expect([...TOOL_NAMES]).toEqual([
      'searchProducts',
      'compareProducts',
      'getProductDetails',
      'getCostSummary',
      'navigateTo',
      'proposePurchase',
      'confirmPurchase',
      'askFamilyPermission',
    ]);
    const buying = TOOL_NAMES.filter((name) => /pay|pago|buy|compr|purchase|checkout|cart|carro/i.test(name));
    expect(buying).toEqual(['proposePurchase', 'confirmPurchase']);
  });

  it('el documento del agente nombra las mismas herramientas', () => {
    const doc = readFileSync(new URL('../docs/agente-elevenlabs.md', import.meta.url), 'utf8');
    for (const name of TOOL_NAMES) expect(doc).toContain(`\`${name}\``);
  });

  it('searchProducts encuentra un producto de la revisión', () => {
    const { data, effect } = call('searchProducts', { query: `ando buscando ${first.keywords[0]} barato` });
    expect(data.encontrado).toBe(true);
    expect((data.productos as { productId: string }[])[0].productId).toBe(first.id);
    expect(effect.kind).toBe('none');
  });

  it('searchProducts responde «¿qué tienen?» con las categorías vigentes y muestra el menú de cuadros', () => {
    for (const query of ['¿Qué tienen?', '¿Qué puedo comparar?', 'catálogo', '']) {
      const { data, effect } = call('searchProducts', { query });
      expect(data.encontrado, query).toBe(true);
      expect(data.tipo, query).toBe('catalogo');
      expect(data.categorias, query).toEqual(listCatalog(catalog));
      expect(effect, query).toEqual({ kind: 'screen', screen: 'productos' });
    }
    expect(listCatalog(catalog).map((item) => item.productId)).toEqual(products.map((product) => product.id));
  });

  it('si el catálogo cambia, cambia la respuesta', () => {
    const smaller: Catalog = { ...catalog, products: products.slice(0, 2) };
    const data = JSON.parse(runTool('searchProducts', smaller, { query: '¿Qué tienen?' }).result) as { categorias: unknown[] };
    expect(data.categorias).toHaveLength(2);
    const empty: Catalog = { ...catalog, products: [{ ...products[0], offers: [] }] };
    expect(listCatalog(empty)).toEqual([]);
  });

  it('compareProducts dice con qué criterio ordena y si hay empate', () => {
    const { data } = call('compareProducts', { productId: first.id });
    expect(String(data.criterioDeOrden)).toMatch(/Precio del producto|Total/);
    expect(typeof data.hayEmpate).toBe('boolean');
  });

  it('searchProducts dice que no tiene el producto, en vez de inventar', () => {
    const { data } = call('searchProducts', { query: 'refrigerador' });
    expect(data.encontrado).toBe(false);
    expect(data.productosDisponibles).toEqual(products.map((product) => spokenName(product.name)));
    expect(JSON.stringify(data)).not.toMatch(/"precio"/);
  });

  it('compareProducts entrega hasta 3 ofertas ordenadas y muestra la comparación', () => {
    const { data, effect } = call('compareProducts', { productId: first.id });
    const offers = data.ofertas as { offerId: string; precio: number; precioEnPalabras: string; opcion: number }[];
    expect(offers.map((offer) => offer.offerId)).toEqual(firstOffers.map((offer) => offer.id));
    expect(offers.length).toBeLessThanOrEqual(3);
    expect(offers[0].opcion).toBe(1);
    expect(offers[0].precio).toBe(firstOffers[0].price);
    expect(offers[0].precioEnPalabras).toMatch(/pesos$/);
    expect(typeof data.porQueConviene).toBe('string');
    expect(effect).toEqual({ kind: 'product', productId: first.id });
  });

  it('getCostSummary lee el resumen y muestra la pantalla de la tienda, sin abrirla', () => {
    const offer = firstOffers[0];
    const { data, effect } = call('getCostSummary', { offerId: offer.id });
    expect(data.tienda).toBe(offer.storeName);
    expect(data.paginaDeLaTienda).toBe(offer.domain);
    // El precio va en palabras, sin signo peso ni cifras con puntos.
    expect(String(data.resumenParaLeer)).toContain(String(data.precioEnPalabras));
    expect(String(data.resumenParaLeer)).not.toMatch(/\$|\d{2,}/);
    expect(effect).toEqual({ kind: 'offer', productId: first.id, offerId: offer.id });
  });

  it('getProductDetails responde con los datos de la oferta', () => {
    const offer = firstOffers[0];
    const { data } = call('getProductDetails', { offerId: offer.id });
    expect(data.modelo).toBe(offer.title);
    expect(data.precio).toBe(offer.price);
  });

  it('navigateTo solo acepta pantallas conocidas', () => {
    expect(call('navigateTo', { screen: 'privacidad' }).effect).toEqual({ kind: 'screen', screen: 'privacidad' });
    expect(call('navigateTo', { screen: 'https://sitio-desconocido.shop' }).effect.kind).toBe('none');
    expect(call('navigateTo', { screen: 'prueba' }).effect.kind).toBe('none');
    expect(call('navigateTo', { screen: 'tienda' }).effect.kind).toBe('none');
    // Ninguna pantalla manda a la página de la tienda: la compra se hace aquí.
    expect(call('navigateTo', { screen: 'tienda', offerId: firstOffers[0].id }).effect.kind).toBe('none');
  });

  it('con identificadores inventados o parámetros dañados responde un error y no cambia la pantalla', () => {
    for (const name of ['compareProducts', 'getProductDetails', 'getCostSummary'] as const) {
      for (const params of [{ productId: 'inventado', offerId: 'inventado' }, {}, null, 'texto', { offerId: 42 }]) {
        const { data, effect } = call(name, params);
        expect(typeof data.error, name).toBe('string');
        expect(effect.kind, name).toBe('none');
      }
    }
  });

  it('las respuestas no llevan direcciones web: la asistente no puede dictar enlaces', () => {
    for (const product of products) {
      const compare = runTool('compareProducts', catalog, { productId: product.id }).result;
      expect(compare).not.toMatch(/https?:\/\//);
      for (const offer of rankOffers(product, stores)) {
        expect(runTool('getCostSummary', catalog, { offerId: offer.id }).result).not.toMatch(/https?:\/\//);
      }
    }
  });
});

describe('claves y permiso de voz', () => {
  it('el código del navegador no nombra ninguna clave', () => {
    const files = ['../src/App.tsx', '../src/components/VoiceAssistant.tsx', '../src/lib/voiceTools.ts'];
    for (const file of files) {
      const source = readFileSync(new URL(file, import.meta.url), 'utf8');
      expect(source, file).not.toMatch(/API_KEY|xi-api-key|VITE_/);
    }
  });

  it('la función de servidor pide las claves al entorno y no las trae escritas', () => {
    const source = readFileSync(new URL('../api/permiso-voz.js', import.meta.url), 'utf8');
    expect(source).toContain('env.ELEVENLABS_API_KEY');
    expect(source).not.toMatch(/sk_[A-Za-z0-9]{10,}/);
  });
});

describe('datos personales en la conversación', () => {
  it('oculta el RUT, el teléfono, la tarjeta y el correo', () => {
    expect(maskPersonalData('mi rut es 11.111.111-1')).toBe(`mi rut es ${HIDDEN}`);
    expect(maskPersonalData('mi rut es 11111111-K')).toBe(`mi rut es ${HIDDEN}`);
    expect(maskPersonalData('llámeme al +56 9 1234 5678')).toBe(`llámeme al ${HIDDEN}`);
    expect(maskPersonalData('la tarjeta es 4111 1111 1111 1111')).toBe(`la tarjeta es ${HIDDEN}`);
    expect(maskPersonalData('escríbame a persona@ejemplo.cl')).toBe(`escríbame a ${HIDDEN}`);
  });

  it('no oculta precios ni medidas', () => {
    for (const text of ['cuesta $18.990', 'tengo 20 lucas', 'hervidor de 1,7 litros', 'menos de 200.000 pesos', 'el 2 de diciembre de 2026']) {
      expect(maskPersonalData(text)).toBe(text);
    }
  });

  it('dice las medidas con coma en palabras', () => {
    expect(spokenName('Hervidor eléctrico de 1,7 litros')).toBe('Hervidor eléctrico de 1 coma 7 litros');
    expect(spokenName('Estufa eléctrica (termoventilador)')).toBe('Estufa eléctrica termoventilador');
  });
});

describe('saludo de Javiera con los productos del catálogo', () => {
  it('nombra los productos de la revisión guardada, cortos y en minúscula', async () => {
    const { catalogPhrase } = await import('../src/lib/format.ts');
    const { products } = await import('../src/data/index.ts');
    expect(catalogPhrase(products.map((product) => product.name))).toBe(
      'tostador, hervidor eléctrico, estufa eléctrica, frazada y audífonos inalámbricos',
    );
  });

  it('une bien uno, dos o ningún producto', async () => {
    const { catalogPhrase } = await import('../src/lib/format.ts');
    expect(catalogPhrase(['Tostador de pan'])).toBe('tostador');
    expect(catalogPhrase(['Tostador de pan', 'Frazada de 2 plazas'])).toBe('tostador y frazada');
    expect(catalogPhrase([])).toBe('');
  });
});
