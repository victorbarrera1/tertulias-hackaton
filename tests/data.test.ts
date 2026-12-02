import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { guide, moments, momentsOf, products, tasks, uiTexts } from '../src/data/index.ts';
import { orderNumberFor } from '../src/lib/practiceData.ts';
import { markedSignals, quoteLocation } from '../src/lib/signals.ts';
import { STEP_ORDER } from '../src/lib/steps.ts';
import type { Moment, Phase } from '../src/types.ts';

const CHANNELS = ['popup', 'email', 'whatsapp', 'chat', 'page'];
const SIGNAL_KINDS = [
  'urgency',
  'too_good',
  'fake_domain',
  'off_site_payment',
  'asks_code',
  'asks_data',
  'unknown_sender',
  'impersonation',
  'trust_sign',
];

const tasksOf = (phase: Phase) => tasks.filter((task) => task.phase === phase);
const momentsOfPhase = (phase: Phase): Moment[] => tasksOf(phase).flatMap((task) => momentsOf(task));

/** Todos los textos de un objeto, sin importar la profundidad. */
function allStrings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(allStrings);
  if (typeof value === 'object' && value !== null) return Object.values(value).flatMap(allStrings);
  return [];
}

describe('products.json', () => {
  it('tiene 8 productos con identificadores únicos', () => {
    expect(products).toHaveLength(8);
    expect(new Set(products.map((product) => product.id)).size).toBe(8);
  });

  it.each(products)('$id tiene datos completos y creíbles', (product) => {
    expect(product.name.length).toBeGreaterThan(3);
    expect(product.category.length).toBeGreaterThan(2);
    expect(product.description.length).toBeGreaterThan(10);
    expect(product.icon.length).toBeGreaterThan(0);
    expect(Number.isInteger(product.price)).toBe(true);
    expect(product.price).toBeGreaterThan(1000);
    expect(product.price).toBeLessThan(200000);
    expect(product.shippingDays).toBeGreaterThanOrEqual(1);
    expect(product.rating).toBeGreaterThanOrEqual(1);
    expect(product.rating).toBeLessThanOrEqual(5);
    if (product.oldPrice !== undefined) expect(product.oldPrice).toBeGreaterThan(product.price);
  });
});

describe('tasks.json', () => {
  it('tiene 1 prueba de entrada, 2 prácticas y 1 prueba de salida, en ese orden', () => {
    expect(tasks.map((task) => task.phase)).toEqual(['pre', 'practice', 'practice', 'post']);
    expect(new Set(tasks.map((task) => task.id)).size).toBe(tasks.length);
  });

  it('solo la práctica lleva guía', () => {
    for (const task of tasks) expect(task.guided).toBe(task.phase === 'practice');
  });

  it.each(tasks)('$id apunta a un producto y a momentos que existen', (task) => {
    expect(products.some((product) => product.id === task.targetProductId)).toBe(true);
    expect(task.goal.length).toBeGreaterThan(5);
    expect(momentsOf(task)).toHaveLength(task.momentIds.length);
    expect(uiTexts.taskIntros[task.id]?.length ?? 0).toBeGreaterThan(20);
  });

  it('reparte los momentos: 2 en la entrada, 4 o 5 en la práctica y 2 en la salida', () => {
    expect(momentsOfPhase('pre')).toHaveLength(2);
    expect(momentsOfPhase('post')).toHaveLength(2);
    expect(momentsOfPhase('practice').length).toBeGreaterThanOrEqual(4);
    expect(momentsOfPhase('practice').length).toBeLessThanOrEqual(5);
  });

  it('usa cada momento en una sola tarea', () => {
    const used = tasks.flatMap((task) => task.momentIds);
    expect(new Set(used).size).toBe(used.length);
    expect([...used].sort()).toEqual(moments.map((moment) => moment.id).sort());
  });

  it.each(['pre', 'practice', 'post'] as Phase[])('la fase %s tiene trampas y al menos un aviso real', (phase) => {
    const verdicts = momentsOfPhase(phase).map((moment) => moment.verdict);
    expect(verdicts).toContain('scam');
    expect(verdicts).toContain('legit');
  });

  it('la entrada y la salida tienen momentos parecidos en tipo', () => {
    const shape = (phase: Phase) =>
      momentsOfPhase(phase).map((moment) => `${moment.atStep}:${moment.channel}:${moment.verdict}`);
    expect(shape('post')).toEqual(shape('pre'));
  });

  it('el precio pedido en cada tarea coincide con el producto', () => {
    for (const task of tasks) {
      const limit = /menos de \$([\d.]+)/.exec(task.goal);
      if (!limit) continue;
      const price = products.find((product) => product.id === task.targetProductId)?.price ?? Infinity;
      expect(price).toBeLessThan(Number(limit[1].replace(/\./g, '')));
    }
  });
});

describe('moments.json', () => {
  it('tiene unos 9 momentos con identificadores únicos', () => {
    expect(moments.length).toBeGreaterThanOrEqual(8);
    expect(moments.length).toBeLessThanOrEqual(10);
    expect(new Set(moments.map((moment) => moment.id)).size).toBe(moments.length);
  });

  it.each(moments)('$id tiene una estructura válida', (moment) => {
    expect(STEP_ORDER).toContain(moment.atStep);
    expect(CHANNELS).toContain(moment.channel);
    expect(['scam', 'legit']).toContain(moment.verdict);
    expect(moment.title.length).toBeGreaterThan(5);
    expect(moment.body.length).toBeGreaterThan(40);
    expect(moment.summary.length).toBeGreaterThan(30);
    expect(moment.whatToDo.length).toBeGreaterThan(20);
    expect(typeof moment.verified).toBe('boolean');
    expect(moment.source.name.length).toBeGreaterThan(0);
    expect(moment.source.url === '[PENDIENTE]' || /^https:\/\//.test(moment.source.url)).toBe(true);
    for (const signal of moment.signals) expect(SIGNAL_KINDS).toContain(signal.kind);
  });

  it.each(moments)('$id: cada cita aparece tal cual en el texto o en el dominio falso', (moment) => {
    expect(moment.signals.length).toBeGreaterThanOrEqual(2);
    for (const signal of moment.signals) {
      expect(signal.explanation.length).toBeGreaterThan(10);
      expect(signal.quote.includes('\n')).toBe(false);
      expect(quoteLocation(moment, signal.quote), `No aparece la cita «${signal.quote}»`).not.toBe('missing');
    }
  });

  it.each(moments)('$id: todas las señales se pueden marcar sin pisarse', (moment) => {
    const quotes = moment.signals.map((signal) => signal.quote);
    const marked = new Set([
      ...markedSignals(moment.body, quotes),
      ...markedSignals(moment.fakeDomain ?? '', quotes),
    ]);
    expect(marked.size).toBe(quotes.length);
  });

  it('las trampas no usan señales de confianza y los avisos reales solo usan esas', () => {
    for (const moment of moments) {
      const kinds = moment.signals.map((signal) => signal.kind);
      if (moment.verdict === 'scam') expect(kinds).not.toContain('trust_sign');
      else expect(new Set(kinds)).toEqual(new Set(['trust_sign']));
    }
  });

  it('solo las trampas llevan a un dominio falso, y ese dominio no es el de la tienda', () => {
    for (const moment of moments) {
      if (moment.fakeDomain === undefined) continue;
      expect(moment.verdict).toBe('scam');
      expect(moment.fakeDomain).not.toBe('tiendaescuela.cl');
      expect(moment.fakeDomain).toMatch(/^[a-z0-9.-]+\.[a-z]{2,}$/);
    }
  });

  it('el correo de confirmación real usa el número de pedido de su compra', () => {
    for (const task of tasks) {
      for (const moment of momentsOf(task)) {
        if (moment.verdict !== 'legit') continue;
        const numbers = `${moment.title} ${moment.body}`.match(/TE-\d+/g) ?? [];
        for (const number of numbers) expect(number).toBe(orderNumberFor(task.id));
      }
    }
  });

  it('ninguna trampa usa el número de pedido real de su compra', () => {
    for (const task of tasks) {
      for (const moment of momentsOf(task)) {
        if (moment.verdict === 'scam') expect(moment.body).not.toContain(orderNumberFor(task.id));
      }
    }
  });

  it('los textos que se leen en voz alta son cortos y no usan el signo $', () => {
    for (const moment of moments) {
      for (const text of [moment.summary, moment.whatToDo]) {
        expect(text.length).toBeLessThanOrEqual(260);
        expect(text).not.toContain('$');
      }
    }
  });
});

describe('fuentes de los momentos', () => {
  interface ResearchSource {
    url: string;
    institution: string;
    official: boolean;
    summary: string;
  }
  const research = JSON.parse(
    readFileSync(new URL('../research/sources.json', import.meta.url), 'utf8'),
  ) as { sources: ResearchSource[] };
  const fuentesDoc = readFileSync(new URL('../docs/fuentes.md', import.meta.url), 'utf8');

  it('research/sources.json tiene fuentes con título, URL, institución y resumen', () => {
    expect(research.sources.length).toBeGreaterThanOrEqual(5);
    for (const source of research.sources) {
      expect(source.url).toMatch(/^https?:\/\//);
      expect(source.institution.length).toBeGreaterThan(1);
      expect(source.summary.length).toBeGreaterThan(20);
    }
  });

  it.each(moments)('$id cita una fuente oficial de la investigación, o queda [PENDIENTE]', (moment) => {
    if (moment.source.url === '[PENDIENTE]') {
      expect(moment.source.name).toBe('[PENDIENTE]');
      return;
    }
    const source = research.sources.find((item) => item.url === moment.source.url);
    expect(source, `La URL de ${moment.id} no está en research/sources.json`).toBeDefined();
    expect(source?.official).toBe(true);
  });

  it.each(moments)('$id aparece en docs/fuentes.md con la misma URL', (moment) => {
    const row = fuentesDoc.split('\n').find((line) => line.includes(`\`${moment.id}\``));
    expect(row, `Falta ${moment.id} en docs/fuentes.md`).toBeDefined();
    expect(row).toContain(moment.source.url);
  });

  it('un momento verificado tiene el nombre de quien lo verificó en docs/fuentes.md', () => {
    for (const moment of moments) {
      if (!moment.verified) continue;
      const row = fuentesDoc.split('\n').find((line) => line.includes(`\`${moment.id}\``)) ?? '';
      const cells = row.split('|').map((cell) => cell.trim());
      const verifiedBy = cells[cells.length - 2] ?? '';
      expect(verifiedBy.length, `${moment.id} está verificado, pero falta el nombre`).toBeGreaterThan(1);
    }
  });
});

describe('guide.json', () => {
  it('tiene una instrucción por paso, en orden', () => {
    expect(guide.map((hint) => hint.step)).toEqual(STEP_ORDER);
  });

  it.each(guide)('el paso $step tiene instrucción y elemento a resaltar', (hint) => {
    expect(hint.instruction.length).toBeGreaterThan(15);
    expect(hint.instruction.length).toBeLessThanOrEqual(160);
    expect(hint.target).toMatch(/^[a-z-]+$/);
  });
});

describe('ui-texts.json', () => {
  it('no tiene textos vacíos', () => {
    const texts = allStrings(uiTexts);
    expect(texts.length).toBeGreaterThan(10);
    for (const text of texts) expect(text.trim().length).toBeGreaterThan(10);
  });

  it('tiene un texto para cada combinación de aviso y respuesta', () => {
    for (const verdict of ['scam', 'legit'] as const) {
      for (const answer of ['continue', 'suspicious', 'unsure'] as const) {
        expect(uiTexts.feedback[`${verdict}_${answer}`].length).toBeGreaterThan(10);
      }
    }
  });
});

describe('principios del contenido', () => {
  // Lo que la persona lee en cada momento. La fuente (source) queda fuera: ahí sí se
  // nombran instituciones reales, porque son las que publican las alertas.
  const momentTexts = moments.flatMap((moment) => [
    moment.sender ?? '',
    moment.title,
    moment.body,
    moment.fakeDomain ?? '',
    moment.summary,
    moment.whatToDo,
    ...moment.signals.flatMap((signal) => [signal.quote, signal.explanation]),
  ]);
  const everything = [...momentTexts, ...allStrings(guide), ...allStrings(uiTexts), ...allStrings(tasks)];

  it('la app nunca dice que algo es seguro', () => {
    const forbidden = /\b(es|son|está|están|totalmente|100%)\s+segur[oa]s?\b|sitio seguro|compra segura|sin riesgo/i;
    for (const text of everything) expect(text, text).not.toMatch(forbidden);
  });

  it('trata de usted', () => {
    const informal = /\b(tú|tu compra|tus|puedes|tienes|quieres|haz clic|toca aquí|compra ahora)\b/i;
    for (const text of [...allStrings(guide), ...allStrings(uiTexts)]) expect(text, text).not.toMatch(informal);
  });

  it('no nombra tiendas, bancos ni servicios de pago reales', () => {
    const brands =
      /falabella|paris\.cl|ripley|mercado\s?libre|lider|sodimac|hites|la polar|abcdin|bancoestado|cuenta\s?rut|santander|banco de chile|bci|scotiabank|itaú|webpay|transbank|mercado\s?pago|mach\b|tenpo|correos de chile|chilexpress|starken|blue express/i;
    for (const text of everything) expect(text, text).not.toMatch(brands);
    for (const text of allStrings(products)) expect(text, text).not.toMatch(brands);
  });
});
