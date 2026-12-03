import { describe, expect, it } from 'vitest';
import { products, snapshot, stores, uiTexts } from '../src/data/index.ts';
import { meetsGoal, durationText, nextAttemptNumber, nextPersonNumber, summarize, summaryText } from '../src/lib/attempts.ts';
import { basisOf, comparedAmount, isStoreUrl, rankOffers } from '../src/lib/compare.ts';
import { searchCatalog } from '../src/lib/search.ts';
import { defaultState, parseState } from '../src/lib/storage.ts';
import type { Attempt } from '../src/types.ts';

/** Tiendas cuyo robots.txt permite leer páginas de producto (docs/investigacion-viabilidad.md). */
const ALLOWED_STORES = ['falabella', 'paris', 'sodimac'];
/** Lo único que se guarda de cada precio. Ni fotos, ni descripciones, ni reseñas. */
const OFFER_FIELDS = ['capturedAt', 'id', 'price', 'shipping', 'store', 'title', 'url'];

function allStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (value && typeof value === 'object') return Object.values(value).flatMap(allStrings);
  return [];
}

describe('foto de precios (src/data/precios.json)', () => {
  const offers = products.flatMap((product) => product.offers);

  it('tiene productos y precios', () => {
    expect(products.length).toBeGreaterThanOrEqual(3);
    expect(offers.length).toBeGreaterThanOrEqual(6);
    for (const product of products) expect(product.offers.length, product.id).toBeGreaterThanOrEqual(1);
  });

  it('solo usa tiendas permitidas', () => {
    expect(Object.keys(stores).sort()).toEqual(ALLOWED_STORES);
    for (const offer of offers) expect(ALLOWED_STORES, offer.id).toContain(offer.store);
  });

  it('cada precio guarda solo nombre, precio, despacho, enlace y hora', () => {
    for (const offer of offers) expect(Object.keys(offer).sort(), offer.id).toEqual(OFFER_FIELDS);
  });

  it('cada enlace es https y es de la tienda que dice', () => {
    for (const offer of offers) expect(isStoreUrl(offer.url, stores[offer.store].domain), offer.url).toBe(true);
  });

  it('los precios son números enteros positivos y las horas son fechas válidas', () => {
    for (const offer of offers) {
      expect(Number.isInteger(offer.price) && offer.price > 0, offer.id).toBe(true);
      expect(offer.shipping === null || (Number.isInteger(offer.shipping) && offer.shipping >= 0), offer.id).toBe(true);
      expect(Number.isNaN(new Date(offer.capturedAt).getTime()), offer.id).toBe(false);
      expect(offer.title.trim().length, offer.id).toBeGreaterThan(3);
    }
    expect(Number.isNaN(new Date(snapshot.capturedAt).getTime())).toBe(false);
  });

  it('los identificadores no se repiten', () => {
    const ids = offers.map((offer) => offer.id);
    expect(new Set(ids).size).toBe(ids.length);
    const productIds = products.map((product) => product.id);
    expect(new Set(productIds).size).toBe(productIds.length);
  });

  it('cada producto se encuentra por su nombre y muestra 3 opciones como máximo', () => {
    for (const product of products) {
      expect(searchCatalog(products, product.keywords[0])[0]?.id, product.id).toBe(product.id);
      const ranked = rankOffers(product, stores);
      expect(ranked.length).toBeGreaterThanOrEqual(1);
      expect(ranked.length).toBeLessThanOrEqual(3);
      const basis = basisOf(ranked);
      for (let i = 1; i < ranked.length; i += 1) {
        expect(comparedAmount(ranked[i], basis)).toBeGreaterThanOrEqual(comparedAmount(ranked[i - 1], basis));
      }
    }
  });
});

describe('textos fijos (src/data/ui-texts.json)', () => {
  const texts = allStrings(uiTexts);

  it('no hay textos vacíos', () => {
    expect(texts.length).toBeGreaterThan(12);
    for (const text of texts) expect(text.trim().length).toBeGreaterThan(5);
  });

  it('nunca promete «el más barato de Chile» ni dice que algo «es seguro»', () => {
    for (const text of texts) {
      expect(text).not.toMatch(/más barato de Chile/i);
      expect(text).not.toMatch(/es seguro|100% seguro/i);
    }
  });

  it('tiene ayuda para cada pantalla', () => {
    expect(Object.keys(uiTexts.help).sort()).toEqual(['comparacion', 'compra', 'familia', 'guia', 'inicio', 'pedido', 'privacidad', 'productos', 'prueba', 'tienda', 'tienda-prueba']);
  });
});

describe('hoja de prueba', () => {
  const base: Attempt = {
    person: 1, attempt: 1, ageRange: '70 a 79', seconds: 200, helpUsed: 0, humanHelp: 0,
    completed: true, choseCheapest: true, mode: 'texto',
  };

  it('la meta pide llegar a la más barata, sin ayuda de otra persona y en menos de 5 minutos', () => {
    expect(meetsGoal(base)).toBe(true);
    expect(meetsGoal({ ...base, humanHelp: 1 })).toBe(false);
    expect(meetsGoal({ ...base, seconds: 300 })).toBe(false);
    expect(meetsGoal({ ...base, completed: false })).toBe(false);
    expect(meetsGoal({ ...base, choseCheapest: false })).toBe(false);
    // Tocar el botón «Ayuda» de la página no es pedirle ayuda a otra persona.
    expect(meetsGoal({ ...base, helpUsed: 2 })).toBe(true);
  });

  it('cuenta personas, no intentos', () => {
    const attempts: Attempt[] = [
      { ...base, person: 1, attempt: 1, humanHelp: 2 },
      { ...base, person: 1, attempt: 2, humanHelp: 0 },
      { ...base, person: 2, attempt: 1, completed: false },
      { ...base, person: 3, attempt: 1 },
      { ...base, person: 3, attempt: 2 },
    ];
    expect(summarize(attempts)).toEqual({
      people: 3,
      peopleMeetingGoal: 2,
      peopleWithSecondAttempt: 2,
      peopleNeedingLessHelp: 1,
      peopleWithNoHelpBothTimes: 1,
    });
    const lines = summaryText(attempts);
    expect(lines[0]).toContain('2 de 3 personas');
    expect(lines.join(' ')).toContain('1 de 2 personas pidieron menos ayuda');
    expect(lines.join(' ')).toContain('No mide una compra ni un ahorro');
  });

  it('sin intentos lo dice, y no inventa resultados', () => {
    expect(summaryText([])).toEqual(['Todavía no hay intentos anotados.']);
  });

  it('numera personas e intentos', () => {
    const attempts: Attempt[] = [base, { ...base, attempt: 2 }, { ...base, person: 2 }];
    expect(nextPersonNumber(attempts)).toBe(3);
    expect(nextAttemptNumber(attempts, 1)).toBe(3);
    expect(nextAttemptNumber(attempts, 5)).toBe(1);
    expect(nextPersonNumber([])).toBe(1);
  });

  it('escribe la duración', () => {
    expect(durationText(45)).toBe('45 s');
    expect(durationText(125)).toBe('2 min 05 s');
  });
});

describe('guardado en el aparato', () => {
  it('parte con todo apagado', () => {
    expect(defaultState()).toEqual({ voiceAuto: false, attempts: [], guide: null, purchases: [] });
  });

  it('ignora datos dañados o con forma desconocida', () => {
    expect(parseState(null)).toEqual(defaultState());
    expect(parseState('{no es json')).toEqual(defaultState());
    expect(parseState('[]')).toEqual(defaultState());
    const raw = JSON.stringify({
      voiceAuto: true,
      attempts: [
        { person: 1, attempt: 1, ageRange: '70 a 79', seconds: 90, helpUsed: 0, humanHelp: 1, completed: true, choseCheapest: true, mode: 'voz' },
        { person: 1, attempt: 2, ageRange: 'Juan Pérez', seconds: 90, helpUsed: 0, humanHelp: 0, completed: true, choseCheapest: true, mode: 'voz' },
        { nombre: 'dato que no corresponde' },
      ],
    });
    const state = parseState(raw);
    expect(state.voiceAuto).toBe(true);
    expect(state.attempts).toHaveLength(1);
  });
});
