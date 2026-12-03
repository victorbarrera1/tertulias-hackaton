import { describe, expect, it } from 'vitest';
import {
  allShippingKnown,
  basisOf,
  budgetText,
  cheapestIds,
  costSummary,
  explain,
  formatDay,
  isStoreUrl,
  MAX_OPTIONS,
  rankOffers,
  sameModel,
  shippingText,
  shortReason,
  spokenDomain,
  spokenOptions,
  spokenSummary,
} from '../src/lib/compare.ts';
import { numberToWords, priceInWords } from '../src/lib/priceWords.ts';
import { editDistance, isCatalogQuestion, normalize, parseBudget, searchCatalog, searchTokens } from '../src/lib/search.ts';
import type { CatalogProduct, StoreInfo } from '../src/types.ts';

const stores: Record<string, StoreInfo> = {
  uno: { name: 'Tienda Uno', domain: 'uno.cl' },
  dos: { name: 'Tienda Dos', domain: 'dos.cl' },
  tres: { name: 'Tienda Tres', domain: 'tres.cl' },
  cuatro: { name: 'Tienda Cuatro', domain: 'cuatro.cl' },
};

function offer(store: string, price: number, shipping: number | null = null) {
  return {
    id: `p-${store}`,
    store,
    title: `Producto de ${store}`,
    price,
    shipping,
    url: `https://www.${store}.cl/producto`,
    capturedAt: '2026-12-03T01:30:00.000Z',
  };
}

function product(offers: ReturnType<typeof offer>[]): CatalogProduct {
  return { id: 'p', name: 'Hervidor', icon: '🫖', keywords: ['hervidor', 'tetera'], offers };
}

describe('precios en palabras', () => {
  it.each([
    [0, 'cero'],
    [1, 'uno'],
    [16, 'dieciséis'],
    [21, 'veintiuno'],
    [30, 'treinta'],
    [45, 'cuarenta y cinco'],
    [100, 'cien'],
    [101, 'ciento uno'],
    [990, 'novecientos noventa'],
    [1000, 'mil'],
    [1001, 'mil uno'],
    [19990, 'diecinueve mil novecientos noventa'],
    [21000, 'veintiún mil'],
    [31500, 'treinta y un mil quinientos'],
    [100000, 'cien mil'],
    [179990, 'ciento setenta y nueve mil novecientos noventa'],
    [1000000, 'un millón'],
    [2500000, 'dos millones quinientos mil'],
  ])('escribe %i como «%s»', (value, words) => {
    expect(numberToWords(value)).toBe(words);
  });

  it('dice los precios con «pesos»', () => {
    expect(priceInWords(19990)).toBe('diecinueve mil novecientos noventa pesos');
    expect(priceInWords(1)).toBe('un peso');
    expect(priceInWords(21)).toBe('veintiún pesos');
    expect(priceInWords(101)).toBe('ciento un pesos');
    expect(priceInWords(2000000)).toBe('dos millones de pesos');
    expect(priceInWords(0)).toBe('cero pesos');
  });

  it('no deja dígitos ni signos en el texto para la voz', () => {
    for (const value of [990, 11990, 28990, 43990, 179990]) {
      expect(priceInWords(value)).not.toMatch(/[\d$.]/);
    }
  });
});

describe('buscador', () => {
  const catalog = [
    { id: 'tostador', name: 'Tostador de pan de 2 rebanadas', keywords: ['tostador', 'tostadora', 'pan'] },
    { id: 'hervidor', name: 'Hervidor eléctrico de 1,7 litros', keywords: ['hervidor', 'tetera', 'agua'] },
    { id: 'estufa', name: 'Estufa eléctrica (termoventilador)', keywords: ['estufa', 'calefactor', 'termoventilador'] },
  ];
  const ids = (query: string) => searchCatalog(catalog, query).map((item) => item.id);

  it('ignora tildes, mayúsculas y signos', () => {
    expect(normalize('¡Hervidor Eléctrico!')).toBe('hervidor electrico');
  });

  it('entiende una frase hablada', () => {
    expect(ids('ando buscando el tostador más barato')).toEqual(['tostador']);
    expect(ids('quiero comprar una tetera')).toEqual(['hervidor']);
  });

  it('perdona un error de tipeo y acepta plurales', () => {
    expect(ids('tostadro')).toEqual(['tostador']);
    expect(ids('estufas')).toEqual(['estufa']);
  });

  it('devuelve varios productos si la búsqueda es amplia', () => {
    expect(ids('electrico').sort()).toEqual(['estufa', 'hervidor']);
  });

  it('no adivina: sin coincidencias devuelve una lista vacía', () => {
    expect(ids('refrigerador')).toEqual([]);
    expect(ids('')).toEqual([]);
    expect(ids('quiero comprar')).toEqual([]);
  });

  it('quita las palabras de relleno y los números', () => {
    expect(searchTokens('busco un hervidor de menos de 20 lucas')).toEqual(['hervidor']);
  });

  it('calcula la distancia entre palabras', () => {
    expect(editDistance('estufa', 'estufa')).toBe(0);
    expect(editDistance('tostadro', 'tostador')).toBe(2);
  });

  it('entiende el presupuesto en lucas, en miles y en pesos', () => {
    expect(parseBudget('un hervidor de menos de 20 lucas')).toBe(20000);
    expect(parseBudget('tengo una luca')).toBe(1000);
    expect(parseBudget('hasta 15 mil')).toBe(15000);
    expect(parseBudget('máximo $19.990')).toBe(19990);
    expect(parseBudget('máximo 25000 pesos')).toBe(25000);
    expect(parseBudget('menos de 200.000')).toBe(200000);
    expect(parseBudget('tostador de 2 rebanadas')).toBeNull();
  });

  it('un número suelto no es un presupuesto', () => {
    expect(parseBudget('estufa de 2000 watts')).toBeNull();
    expect(parseBudget('termoventilador 1500 W')).toBeNull();
    expect(parseBudget('hasta 2000 watts')).toBeNull();
    expect(parseBudget('televisor 4000')).toBeNull();
  });

  it('reconoce la pregunta por el catálogo', () => {
    for (const text of ['¿Qué tienen?', '¿Qué tienen en el catálogo?', '¿Qué puedo comparar?', '¿Qué productos puede comparar aquí?', 'catálogo']) {
      expect(isCatalogQuestion(text), text).toBe(true);
    }
    for (const text of ['busco un tostador', 'refrigerador', '']) {
      expect(isCatalogQuestion(text), text).toBe(false);
    }
  });
});

describe('comparación', () => {
  it('ordena de menor a mayor total y muestra 3 opciones como máximo', () => {
    const ranked = rankOffers(product([offer('uno', 30000), offer('dos', 20000), offer('tres', 25000), offer('cuatro', 22000)]), stores);
    expect(MAX_OPTIONS).toBe(3);
    expect(ranked.map((item) => item.store)).toEqual(['dos', 'cuatro', 'tres']);
    expect(ranked[0].storeName).toBe('Tienda Dos');
    expect(ranked[0].domain).toBe('dos.cl');
  });

  it('suma el despacho al total cuando se conoce', () => {
    const ranked = rankOffers(product([offer('uno', 20000, 4000), offer('dos', 22000, 0)]), stores);
    expect(ranked.map((item) => item.total)).toEqual([22000, 24000]);
    expect(ranked[0].store).toBe('dos');
    expect(allShippingKnown(ranked)).toBe(true);
    expect(explain(ranked)).toContain('porque el despacho es gratis');
  });

  it('no inventa el despacho: si no se conoce, lo dice', () => {
    const ranked = rankOffers(product([offer('uno', 21990), offer('dos', 18990)]), stores);
    expect(ranked[0].total).toBeNull();
    expect(ranked[0].price).toBe(18990);
    expect(basisOf(ranked)).toBe('precio');
    expect(ranked[0].shippingKnown).toBe(false);
    expect(allShippingKnown(ranked)).toBe(false);
    expect(shippingText(ranked[0])).toBe('La tienda no lo publica: falta confirmarlo');
    expect(explain(ranked)).toBe(
      'La opción de Tienda Dos tiene el menor precio publicado entre las opciones que tengo: $3.000 menos que la segunda. Falta confirmar el despacho.',
    );
  });

  it('explica el empate y la opción única', () => {
    expect(explain(rankOffers(product([offer('uno', 19990), offer('dos', 19990)]), stores))).toContain('el mismo precio');
    expect(explain(rankOffers(product([offer('uno', 19990)]), stores))).toContain('única opción');
    expect(explain([])).toBe('');
  });

  it('con despachos conocidos solo en algunas opciones, ordena por precio y nunca da una diferencia negativa', () => {
    const ranked = rankOffers(product([offer('uno', 20000, 9000), offer('dos', 22000), offer('tres', 25000, 0)]), stores);
    expect(basisOf(ranked)).toBe('precio');
    expect(ranked.map((item) => item.store)).toEqual(['uno', 'dos', 'tres']);
    expect(explain(ranked)).toContain('el menor precio publicado entre las opciones que tengo: $2.000 menos');
    expect(explain(ranked)).not.toContain('-$');
    expect(ranked.map((item) => item.total)).toEqual([29000, null, 25000]);
  });

  it('con empate, todas las opciones empatadas son la de menor precio', () => {
    const ranked = rankOffers(product([offer('uno', 19990), offer('dos', 19990), offer('tres', 33990)]), stores);
    expect(cheapestIds(ranked).sort()).toEqual(['p-dos', 'p-uno']);
    expect(cheapestIds(ranked)).not.toContain('p-tres');
    expect(explain(ranked)).toContain('Tienda Uno y Tienda Dos tienen el mismo precio');
    expect(explain(ranked)).toContain('falta el despacho');
    expect(cheapestIds(rankOffers(product([offer('uno', 21990), offer('dos', 18990)]), stores))).toEqual(['p-dos']);
    expect(cheapestIds([])).toEqual([]);
  });

  it('da una razón corta para cada opción', () => {
    const ranked = rankOffers(product([offer('uno', 21990), offer('dos', 18990), offer('tres', 28990)]), stores);
    expect(shortReason(ranked, 'p-dos')).toBe('El menor precio publicado entre estas opciones.');
    expect(shortReason(ranked, 'p-uno')).toBe('Cuesta $3.000 más que la de menor precio.');
    const tie = rankOffers(product([offer('uno', 19990), offer('dos', 19990), offer('tres', 33990)]), stores);
    expect(shortReason(tie, 'p-uno')).toBe('Mismo precio que Tienda Dos.');
    expect(shortReason(tie, 'p-tres')).toBe('Cuesta $14.000 más que la de menor precio.');
    const known = rankOffers(product([offer('uno', 20000, 4000), offer('dos', 22000, 0)]), stores);
    expect(shortReason(known, 'p-dos')).toBe('La de menor total: $2.000 menos que la siguiente.');
    expect(shortReason(rankOffers(product([offer('uno', 19990)]), stores), 'p-uno')).toBe('Es la única opción que tenemos.');
    expect(shortReason(ranked, 'inventado')).toBe('');
  });

  it('no afirma que alcanza con un presupuesto si falta el despacho', () => {
    const ranked = rankOffers(product([offer('uno', 19990), offer('dos', 19990)]), stores);
    expect(budgetText(ranked, 20000)).toBe('El producto cuesta $19.990. Para saber si le alcanza con $20.000, falta el despacho.');
    expect(budgetText(ranked, 15000)).toContain('El más barato que revisamos cuesta $19.990');
    const known = rankOffers(product([offer('uno', 19990, 3990)]), stores);
    expect(budgetText(known, 25000)).toContain('Hay opciones dentro de ese monto, con el despacho incluido');
    expect(budgetText(known, 20000)).toContain('No tenemos opciones dentro de ese monto');
  });

  it('deja fuera las tiendas desconocidas y los enlaces que no son de la tienda', () => {
    const fake = { ...offer('uno', 1000), url: 'https://uno.cl.ofertas-falsas.shop/producto' };
    const unknown = offer('otra', 500);
    const ranked = rankOffers(product([fake, unknown, offer('dos', 20000)]), stores);
    expect(ranked.map((item) => item.store)).toEqual(['dos']);
  });

  it('reconoce solo enlaces https del dominio de la tienda', () => {
    expect(isStoreUrl('https://www.falabella.com/falabella-cl/product/1', 'falabella.com')).toBe(true);
    expect(isStoreUrl('https://falabella.com/x', 'falabella.com')).toBe(true);
    expect(isStoreUrl('http://www.falabella.com/x', 'falabella.com')).toBe(false);
    expect(isStoreUrl('https://falabella.com.ofertas.shop/x', 'falabella.com')).toBe(false);
    expect(isStoreUrl('https://mifalabella.com/x', 'falabella.com')).toBe(false);
    expect(isStoreUrl('javascript:alert(1)', 'falabella.com')).toBe(false);
    expect(isStoreUrl('no es un enlace', 'falabella.com')).toBe(false);
  });

  it('escribe la fecha de la revisión en hora de Chile', () => {
    expect(formatDay('2026-12-03T01:30:00.000Z')).toBe('2 de diciembre de 2026');
    expect(formatDay('no es fecha')).toBe('fecha desconocida');
  });

  it('arma el resumen de costos y lo dice con los precios en palabras', () => {
    const item = product([offer('uno', 19990, 3990)]);
    const [ranked] = rankOffers(item, stores);
    const summary = costSummary(item, ranked);
    expect(summary.total).toBe(23980);
    const spoken = spokenSummary(summary);
    expect(spoken).toContain('diecinueve mil novecientos noventa pesos');
    expect(spoken).toContain('veintitrés mil novecientos ochenta pesos');
    expect(spoken).not.toMatch(/\$|\d/);
  });

  it('el resumen hablado no da un total si el despacho no se conoce', () => {
    const item = product([offer('uno', 19990)]);
    const [ranked] = rankOffers(item, stores);
    const spoken = spokenSummary(costSummary(item, ranked));
    expect(spoken).toContain('La tienda no publica el despacho: falta confirmarlo.');
    expect(spoken).not.toContain('El total es');
  });

  it('lee las opciones en voz alta, con la frase que enseña al final', () => {
    const item = product([offer('uno', 21990), offer('dos', 18990)]);
    const ranked = rankOffers(item, stores);
    const lines = spokenOptions(item, ranked);
    expect(lines[0]).toBe('Hervidor.');
    expect(lines[1]).toBe('Opción 1: Tienda Dos, dieciocho mil novecientos noventa pesos.');
    expect(lines[lines.length - 1]).toBe(explain(ranked));
  });

  it('dice el dominio de la tienda para la voz', () => {
    expect(spokenDomain('falabella.com')).toBe('falabella punto com');
  });

  it('nunca promete el mejor precio: dice «el menor precio publicado entre las opciones que tengo»', () => {
    const ranked = rankOffers(product([offer('uno', 22990), offer('dos', 19990)]), stores);
    const said = `${explain(ranked)} ${shortReason(ranked, 'p-dos')}`;
    expect(said).toContain('el menor precio publicado entre las opciones que tengo');
    expect(said).toContain('Falta confirmar el despacho');
    expect(said).not.toMatch(/mejor precio|más barato de Chile|del mercado/i);
  });

  it('distingue el mismo producto de un modelo parecido', () => {
    expect(sameModel([{ title: 'Tostador Thomas TH-117' }, { title: 'tostador  THOMAS th-117' }])).toBe(true);
    expect(sameModel([{ title: 'Tostador Thomas TH-117' }, { title: 'Tostador de pan TMB8052' }])).toBe(false);
    expect(sameModel([{ title: 'Uno solo' }])).toBe(true);
  });
});
