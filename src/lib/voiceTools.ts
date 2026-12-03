import type { CatalogProduct, RankedOffer, Screen, StoreInfo } from '../types.ts';
import { basisOf, cheapestIds, costSummary, explain, formatDay, rankOffers, spokenDomain, spokenSummary, TIP } from './compare.ts';
import type { GuideStep } from './guide.ts';
import { priceInWords } from './priceWords.ts';
import { isCatalogQuestion, searchCatalog } from './search.ts';
import { DELIVERY_TEXT, refusalSpoken, TEST_CARD } from './family.ts';
import { familyStore, type FamilyStore } from './familyStore.ts';

// Herramientas de la asistente de voz. Los nombres y los parámetros son los mismos que están
// configurados en el agente de ElevenLabs (docs/agente-elevenlabs.md).
//
// Cada herramienta responde solo con datos de la revisión guardada. Si no hay dato, lo dice:
// la asistente no puede inventar precios, tiendas ni descuentos.
// Pagar solo es posible con el permiso de compras de la familia: proposePurchase revisa las reglas
// y confirmPurchase solo acepta una propuesta vigente que las cumpla. La IA no puede saltarse una regla.

export interface Catalog {
  products: CatalogProduct[];
  stores: Record<string, StoreInfo>;
  capturedAt: string;
}

/** Lo que la página debe mostrar después de una herramienta. */
export type ToolEffect =
  | { kind: 'none' }
  | { kind: 'product'; productId: string }
  | { kind: 'offer'; productId: string; offerId: string }
  | { kind: 'guide'; productId: string; offerId: string; step?: GuideStep }
  | { kind: 'practice'; productId: string; offerId: string }
  | { kind: 'purchase'; quoteId: string }
  | { kind: 'order'; orderId: string }
  | { kind: 'screen'; screen: Screen };

export interface ToolOutcome {
  /** Respuesta para la asistente, en JSON. */
  result: string;
  effect: ToolEffect;
}

const NO_EFFECT: ToolEffect = { kind: 'none' };
const SCREENS: Screen[] = ['inicio', 'comparacion', 'privacidad', 'tienda', 'guia', 'tienda-prueba'];
const SHIPPING_UNKNOWN = 'No se conoce. Lo calcula la tienda según la comuna y se suma al final.';

function reply(data: unknown, effect: ToolEffect = NO_EFFECT): ToolOutcome {
  return { result: JSON.stringify(data), effect };
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, 200) : '';
}

/** Nombre para decir en voz alta: «1,7 litros» se dice «1 coma 7 litros». */
export function spokenName(name: string): string {
  return name.replace(/(\d),(\d)/g, '$1 coma $2').replace(/[()]/g, '');
}

function availableNames(catalog: Catalog): string[] {
  return catalog.products.map((product) => spokenName(product.name));
}

/** Categorías con ofertas vigentes. La misma lista sirve a la voz y a la búsqueda escrita. */
export function listCatalog(catalog: Catalog): { productId: string; nombre: string }[] {
  return catalog.products
    .filter((product) => rankOffers(product, catalog.stores).length > 0)
    .map((product) => ({ productId: product.id, nombre: spokenName(product.name) }));
}

function findByOffer(catalog: Catalog, offerId: string): { product: CatalogProduct; offer: RankedOffer; option: number } | null {
  for (const product of catalog.products) {
    const ranked = rankOffers(product, catalog.stores);
    const index = ranked.findIndex((offer) => offer.id === offerId);
    if (index >= 0) return { product, offer: ranked[index], option: index + 1 };
  }
  return null;
}

function offerData(offer: RankedOffer, option: number) {
  return {
    offerId: offer.id,
    opcion: option,
    tienda: offer.storeName,
    modelo: offer.title,
    precio: offer.price,
    precioEnPalabras: priceInWords(offer.price),
    despacho: offer.shipping === null ? SHIPPING_UNKNOWN : offer.shipping === 0 ? 'Gratis' : priceInWords(offer.shipping),
    total: offer.total,
    totalEnPalabras: offer.total !== null ? priceInWords(offer.total) : 'No se conoce: falta el despacho.',
    revisadoEl: formatDay(offer.capturedAt),
  };
}

export function searchProductsTool(catalog: Catalog, params: Record<string, unknown>): ToolOutcome {
  const query = text(params.query);
  const found = searchCatalog(catalog.products, query).slice(0, 5);
  // «¿Qué tienen?»: la lista de categorías es una respuesta correcta, no una búsqueda fallida.
  // Sale de las ofertas vigentes: si el catálogo cambia, cambia la respuesta.
  if (found.length === 0 && (query === '' || isCatalogQuestion(query))) {
    return reply({
      encontrado: true,
      tipo: 'catalogo',
      categorias: listCatalog(catalog),
      tiendasRevisadas: Object.values(catalog.stores).map((store) => store.name),
      revisadoEl: formatDay(catalog.capturedAt),
      mensaje: 'Estas son todas las categorías que se pueden comparar. En pantalla está el menú de cuadros, uno por producto. Dígalas y pregunte cuál le interesa.',
    }, { kind: 'screen', screen: 'productos' });
  }
  if (found.length === 0) {
    return reply({
      encontrado: false,
      mensaje: 'No tenemos ese producto en la revisión. No invente un precio.',
      productosDisponibles: availableNames(catalog),
    });
  }
  return reply({
    encontrado: true,
    tipo: 'busqueda',
    productos: found.map((product) => ({ productId: product.id, nombre: spokenName(product.name) })),
  });
}

export function compareProductsTool(catalog: Catalog, params: Record<string, unknown>): ToolOutcome {
  const productId = text(params.productId);
  const product = catalog.products.find((item) => item.id === productId);
  if (!product) {
    return reply({ error: 'No existe ese productId. Use searchProducts primero.', productosDisponibles: availableNames(catalog) });
  }
  const offers = rankOffers(product, catalog.stores);
  if (offers.length === 0) return reply({ error: 'No tenemos precios de ese producto.' });
  return reply(
    {
      producto: spokenName(product.name),
      tiendasRevisadas: Object.values(catalog.stores).map((store) => store.name),
      revisadoEl: formatDay(catalog.capturedAt),
      ofertas: offers.map((offer, index) => offerData(offer, index + 1)),
      criterioDeOrden:
        basisOf(offers) === 'total'
          ? 'Total: precio más despacho.'
          : 'Precio del producto. Falta el despacho, así que no se conoce el total ni se puede asegurar que alcance con un presupuesto.',
      hayEmpate: cheapestIds(offers).length > 1,
      porQueConviene: explain(offers),
      nota: 'Son productos parecidos, no idénticos. Los precios son de una revisión guardada, no en vivo.',
    },
    { kind: 'product', productId: product.id },
  );
}

export function getProductDetailsTool(catalog: Catalog, params: Record<string, unknown>): ToolOutcome {
  const match = findByOffer(catalog, text(params.offerId));
  if (!match) return reply({ error: 'No existe ese offerId. Use compareProducts primero.' });
  return reply({
    producto: spokenName(match.product.name),
    ...offerData(match.offer, match.option),
    nota: 'No tenemos más detalles del producto. Están en la página de la tienda.',
  });
}

export function getCostSummaryTool(catalog: Catalog, params: Record<string, unknown>): ToolOutcome {
  const match = findByOffer(catalog, text(params.offerId));
  if (!match) return reply({ error: 'No existe ese offerId. Use compareProducts primero.' });
  const summary = costSummary(match.product, match.offer);
  return reply(
    {
      producto: spokenName(summary.product),
      modelo: summary.title,
      tienda: summary.store,
      paginaDeLaTienda: summary.domain,
      paginaDeLaTiendaEnPalabras: spokenDomain(summary.domain),
      precioEnPalabras: priceInWords(summary.price),
      despacho: summary.shipping === null ? SHIPPING_UNKNOWN : summary.shipping === 0 ? 'Gratis' : priceInWords(summary.shipping),
      totalEnPalabras: summary.total !== null ? priceInWords(summary.total) : 'No se conoce: falta el despacho.',
      resumenParaLeer: spokenName(spokenSummary(summary)),
      consejo: TIP,
      siguiente:
        'Si la persona la quiere, use proposePurchase con este offerId: así compra aquí mismo, con el permiso de su familia. Si no hay permiso de compras, ofrezca guiarla: navigateTo con screen "guia" y este offerId.',
    },
    { kind: 'offer', productId: match.product.id, offerId: match.offer.id },
  );
}

export function navigateToTool(catalog: Catalog, params: Record<string, unknown>): ToolOutcome {
  // «guia-carro», «guia-despacho», «guia-pago» y «guia-despues» abren la guía en ese paso.
  const requested = text(params.screen);
  const stepMatch = /^guia-(carro|despacho|pago|despues)$/.exec(requested);
  if (stepMatch) {
    const match = findByOffer(catalog, text(params.offerId));
    if (!match) return reply({ error: 'Para mostrar un paso de la guía falta un offerId válido.' });
    const step = stepMatch[1] as GuideStep;
    return reply(
      {
        ok: true,
        mensaje:
          step === 'pago'
            ? 'En pantalla está el paso del pago. La conversación termina en unos segundos y el micrófono queda apagado mientras la persona paga. Despídase sin hacer preguntas.'
            : 'En pantalla está ese paso de la guía. Diga la misma instrucción, una sola.',
      },
      { kind: 'guide', productId: match.product.id, offerId: match.offer.id, step },
    );
  }
  const screen = requested as Screen;
  if (!SCREENS.includes(screen)) {
    return reply({ error: 'Pantalla desconocida.', pantallas: SCREENS });
  }
  if (screen === 'guia' || screen === 'tienda-prueba') {
    const match = findByOffer(catalog, text(params.offerId));
    if (!match) return reply({ error: `Para la pantalla «${screen}» falta un offerId válido.` });
    return reply(
      {
        ok: true,
        mensaje:
          screen === 'guia'
            ? 'En pantalla está la guía para comprar, con un paso a la vez. Usted no ve la tienda: pregunte dónde va la persona.'
            : 'En pantalla está la tienda de prueba del equipo. No es una tienda real y no se cobra dinero.',
      },
      { kind: screen === 'guia' ? 'guide' : 'practice', productId: match.product.id, offerId: match.offer.id },
    );
  }
  if (screen === 'tienda') {
    const match = findByOffer(catalog, text(params.offerId));
    if (!match) return reply({ error: 'Para la pantalla «tienda» falta un offerId válido.' });
    return reply(
      {
        ok: true,
        mensaje: `En pantalla está el botón «Abrir ${match.offer.domain}». Solo la persona puede tocarlo.`,
      },
      { kind: 'guide', productId: match.product.id, offerId: match.offer.id, step: 'antes' },
    );
  }
  return reply({ ok: true, pantalla: screen }, { kind: 'screen', screen });
}

export function proposePurchaseTool(catalog: Catalog, params: Record<string, unknown>, store: FamilyStore): ToolOutcome {
  const match = findByOffer(catalog, text(params.offerId));
  if (!match) return reply({ error: 'No existe ese offerId. Use compareProducts primero.' });
  const { plan } = store.getState();
  const result = store.propose(match.product, match.offer);
  if (!plan) {
    return reply({
      sePuedeComprar: false,
      motivo: refusalSpoken('sin-permiso', null, result.check),
      siguiente:
        'Esta persona no tiene un permiso de compras de su familia. Ofrezca guiarla para comprar ella en la tienda: use navigateTo con screen "guia" y este offerId.',
    });
  }
  const quote = result.quote!;
  const common = {
    quoteId: quote.id,
    producto: spokenName(quote.product),
    modelo: quote.title,
    tienda: quote.storeName,
    precioEnPalabras: priceInWords(quote.price),
    despachoEnPalabras: priceInWords(quote.shipping),
    despachoNota: quote.serviceShipping ? 'Despacho a domicilio del servicio, tarifa fija.' : 'Despacho de la tienda.',
    totalEnPalabras: priceInWords(quote.total),
    pagaCon: `La tarjeta de ${plan.familyName}, ${plan.relation}, con su permiso de compras.`,
    quedaEsteMesEnPalabras: priceInWords(result.check.available),
  };
  if (!result.ok) {
    return reply(
      {
        ...common,
        sePuedeComprar: false,
        motivo: refusalSpoken(result.check.refusal!, plan, result.check, quote.storeName),
        siguiente: `No se puede comprar. Diga el motivo en una frase, sin culpas. Ofrezca ver otra opción o pedirle permiso a ${plan.familyName}: en pantalla está el botón «Pedirle permiso a ${plan.familyName}». Nunca intente saltarse la regla.`,
      },
      { kind: 'purchase', quoteId: quote.id },
    );
  }
  return reply(
    {
      ...common,
      sePuedeComprar: true,
      resumenParaLeer: `${spokenName(quote.product)} en ${quote.storeName}. Precio ${priceInWords(quote.price)}, más ${priceInWords(quote.shipping)} de despacho a su casa. Total: ${priceInWords(quote.total)}. Lo paga ${plan.familyName} con su permiso de compras.`,
      siguiente:
        'Lea el resumen y pregunte: «¿Lo compro?». Use confirmPurchase con este quoteId solo si la persona dice que sí de forma clara. Si duda o dice que no, no compre.',
      vigencia: 'La propuesta vale 5 minutos.',
    },
    { kind: 'purchase', quoteId: quote.id },
  );
}

export function confirmPurchaseTool(_catalog: Catalog, params: Record<string, unknown>, store: FamilyStore): ToolOutcome {
  const result = store.confirm(text(params.quoteId));
  if (!result.ok) {
    const { plan } = store.getState();
    const motivo =
      result.error === 'no-existe'
        ? 'No existe esa propuesta. Use proposePurchase primero.'
        : result.error === 'usada'
          ? 'Esa compra ya se hizo. No la repita.'
          : result.error === 'vencida'
            ? 'La propuesta venció: pasaron más de 5 minutos. Use proposePurchase de nuevo y vuelva a preguntar.'
            : result.check
              ? refusalSpoken(result.check.refusal!, plan, result.check)
              : 'No se pudo comprar.';
    return reply({ comprado: false, motivo, nota: 'No se hizo ningún cargo. No diga que la compra está hecha.' });
  }
  const { order } = result;
  const { plan } = store.getState();
  return reply(
    {
      comprado: true,
      pedido: order.id,
      pedidoParaDecir: order.id.replace('DC-', 'D C ').split('').join(' ').replace(/\s+/g, ' '),
      producto: spokenName(order.product),
      tienda: order.storeName,
      totalEnPalabras: priceInWords(order.total),
      llega: DELIVERY_TEXT,
      pagadoCon: `Tarjeta de prueba ${TEST_CARD.brand} terminada en ${TEST_CARD.last4}, de ${plan?.familyName ?? 'su familia'}.`,
      familia: plan ? `${plan.familyName} ve la compra en su pantalla de Compras en familia.` : '',
      nota: 'Es una compra de prueba: no se cobró dinero real ni se hizo el pedido en la tienda. Dígalo si la persona pregunta.',
      siguiente: 'Diga que quedó comprado, cuándo llega y que su familia lo puede ver. Después dé un consejo corto.',
    },
    { kind: 'order', orderId: order.id },
  );
}

export const TOOL_NAMES = [
  'searchProducts',
  'compareProducts',
  'getProductDetails',
  'getCostSummary',
  'navigateTo',
  'proposePurchase',
  'confirmPurchase',
] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

export function runTool(name: ToolName, catalog: Catalog, params: unknown, store: FamilyStore = familyStore): ToolOutcome {
  const safe = params && typeof params === 'object' ? (params as Record<string, unknown>) : {};
  switch (name) {
    case 'searchProducts':
      return searchProductsTool(catalog, safe);
    case 'compareProducts':
      return compareProductsTool(catalog, safe);
    case 'getProductDetails':
      return getProductDetailsTool(catalog, safe);
    case 'getCostSummary':
      return getCostSummaryTool(catalog, safe);
    case 'navigateTo':
      return navigateToTool(catalog, safe);
    case 'proposePurchase':
      return proposePurchaseTool(catalog, safe, store);
    case 'confirmPurchase':
      return confirmPurchaseTool(catalog, safe, store);
  }
}
