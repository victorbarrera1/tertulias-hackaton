import { describe, expect, it } from 'vitest';
import { moments } from '../src/data/index.ts';
import { markedSignals, markSignals, quoteLocation, toParagraphs } from '../src/lib/signals.ts';
import { defaultState, loadState, parseState, saveState, clearState } from '../src/lib/storage.ts';
import { momentExcerpt, trustLink, trustMessage } from '../src/lib/trust.ts';

describe('señales marcadas en el texto', () => {
  it('marca la primera aparición de cada cita, con su número', () => {
    const segments = markSignals('Solo por hoy: frazada a $3.990. Solo por hoy.', ['a $3.990', 'Solo por hoy']);
    expect(segments).toEqual([
      { text: 'Solo por hoy', signal: 1 },
      { text: ': frazada ', signal: null },
      { text: 'a $3.990', signal: 0 },
      { text: '. Solo por hoy.', signal: null },
    ]);
  });

  it('devuelve el texto completo si no hay citas', () => {
    expect(markSignals('Hola.', [])).toEqual([{ text: 'Hola.', signal: null }]);
    expect(markSignals('Hola.', ['no está'])).toEqual([{ text: 'Hola.', signal: null }]);
  });

  it('no pierde ni cambia texto al marcar', () => {
    for (const moment of moments) {
      const quotes = moment.signals.map((signal) => signal.quote);
      const rebuilt = markSignals(moment.body, quotes)
        .map((segment) => segment.text)
        .join('');
      expect(rebuilt).toBe(moment.body);
    }
  });

  it('si dos citas se pisan, marca solo la primera', () => {
    const segments = markSignals('pague hoy el arancel', ['pague hoy', 'hoy el arancel']);
    expect(segments).toEqual([
      { text: 'pague hoy', signal: 0 },
      { text: ' el arancel', signal: null },
    ]);
    expect(markedSignals('pague hoy el arancel', ['pague hoy', 'hoy el arancel'])).toEqual([0]);
  });

  it('separa los párrafos por salto de línea', () => {
    const paragraphs = toParagraphs(markSignals('Uno dos.\nTres cuatro.', ['dos', 'Tres']));
    expect(paragraphs).toEqual([
      [
        { text: 'Uno ', signal: null },
        { text: 'dos', signal: 0 },
        { text: '.', signal: null },
      ],
      [
        { text: 'Tres', signal: 1 },
        { text: ' cuatro.', signal: null },
      ],
    ]);
  });

  it('dice dónde aparece una cita', () => {
    const moment = { body: 'Compre ahora.', fakeDomain: 'tienda-copia.shop' };
    expect(quoteLocation(moment, 'Compre ahora')).toBe('body');
    expect(quoteLocation(moment, 'tienda-copia.shop')).toBe('domain');
    expect(quoteLocation(moment, 'otra cosa')).toBe('missing');
    expect(quoteLocation(moment, '')).toBe('missing');
    expect(quoteLocation({ body: 'Hola.' }, 'tienda-copia.shop')).toBe('missing');
  });
});

describe('avance guardado en el aparato', () => {
  const good = {
    taskId: 'pre-1',
    phase: 'pre',
    completed: true,
    helpUsed: 2,
    steps: 9,
    answers: [{ momentId: 'pre-oferta-copia', answer: 'continue', verdict: 'scam' }],
  };

  it('empieza sin consentimiento, con voz y sin registros', () => {
    expect(defaultState()).toEqual({ consent: false, voiceAuto: true, records: [] });
    expect(parseState(null)).toEqual(defaultState());
    expect(parseState('')).toEqual(defaultState());
  });

  it('lee un estado válido', () => {
    const raw = JSON.stringify({ consent: true, voiceAuto: false, records: [good] });
    expect(parseState(raw)).toEqual({ consent: true, voiceAuto: false, records: [good] });
  });

  it('no se rompe con datos dañados', () => {
    expect(parseState('{esto no es json')).toEqual(defaultState());
    expect(parseState('"texto"')).toEqual(defaultState());
    expect(parseState('null')).toEqual(defaultState());
    expect(parseState('[1,2,3]')).toEqual(defaultState());
  });

  it('descarta los registros mal formados y conserva los buenos', () => {
    const raw = JSON.stringify({
      consent: 'sí',
      records: [
        good,
        { ...good, phase: 'otra' },
        { ...good, helpUsed: -1 },
        { ...good, answers: [{ momentId: 'x', answer: 'tal vez', verdict: 'scam' }] },
        'basura',
        null,
      ],
    });
    expect(parseState(raw)).toEqual({ consent: false, voiceAuto: true, records: [good] });
  });

  it('no lanza errores si el navegador no tiene almacenamiento', () => {
    // Las pruebas corren en Node, donde no existe window.localStorage.
    expect(() => saveState(defaultState())).not.toThrow();
    expect(() => clearState()).not.toThrow();
    expect(loadState()).toEqual(defaultState());
  });
});

describe('«Preguntarle a alguien de confianza»', () => {
  const moment = { title: 'Su pedido está retenido', body: 'Pague el arancel aquí.\nSi no paga, se devuelve.' };

  it('escribe el mensaje pedido, con el aviso entre comillas', () => {
    expect(trustMessage(moment)).toBe(
      'Hola, estaba comprando en internet y me apareció esto: "Su pedido está retenido. Pague el arancel aquí. Si no paga, se devuelve". ¿Me ayudas a revisarlo?',
    );
  });

  it('no repite el punto después de un título con signo', () => {
    expect(momentExcerpt({ title: '¡Ganó un premio!', body: 'Escriba sus datos.' })).toBe(
      '¡Ganó un premio! Escriba sus datos',
    );
  });

  it('acorta los avisos largos', () => {
    const long = { title: 'Aviso', body: 'palabra '.repeat(100) };
    const excerpt = momentExcerpt(long);
    expect(excerpt.length).toBeLessThanOrEqual(281);
    expect(excerpt.endsWith('…')).toBe(true);
  });

  it('abre wa.me sin ningún número de teléfono', () => {
    const link = trustLink(moment);
    expect(link.startsWith('https://wa.me/?text=')).toBe(true);
    expect(decodeURIComponent(link.slice('https://wa.me/?text='.length))).toBe(trustMessage(moment));
  });

  it.each(moments)('$id genera un enlace válido', (item) => {
    const link = trustLink(item);
    expect(link).toMatch(/^https:\/\/wa\.me\/\?text=/);
    expect(link.length).toBeLessThan(2000);
    expect(link).not.toMatch(/\s/);
  });
});
