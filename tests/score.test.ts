import { describe, expect, it } from 'vitest';
import {
  beforeAfter,
  describeFalseAlarms,
  describePhase,
  describePurchase,
  describeScams,
  falseAlarmsCell,
  joinParts,
  scamsCell,
} from '../src/lib/progressText.ts';
import { isGoodAnswer, scorePhase, scoreRecords } from '../src/lib/score.ts';
import type { MomentAnswer, PhaseScore, TaskRecord } from '../src/types.ts';

function record(partial: Partial<TaskRecord> & { answers?: MomentAnswer[] }): TaskRecord {
  return {
    taskId: 'pre-1',
    phase: 'pre',
    completed: true,
    helpUsed: 0,
    steps: 6,
    answers: [],
    ...partial,
  };
}

function score(partial: Partial<PhaseScore>): PhaseScore {
  return {
    completed: true,
    helpUsed: 0,
    steps: 6,
    scamsTotal: 0,
    scamsDetected: 0,
    scamsUnsure: 0,
    scamsMissed: 0,
    legitTotal: 0,
    falseAlarms: 0,
    ...partial,
  };
}

describe('reglas de puntaje', () => {
  it('una trampa con «Esto es sospechoso» cuenta como detectada', () => {
    const result = scoreRecords([record({ answers: [{ momentId: 'a', answer: 'suspicious', verdict: 'scam' }] })]);
    expect(result).toMatchObject({ scamsTotal: 1, scamsDetected: 1, scamsUnsure: 0, scamsMissed: 0 });
  });

  it('una trampa con «No estoy seguro» cuenta como duda (conducta segura)', () => {
    const result = scoreRecords([record({ answers: [{ momentId: 'a', answer: 'unsure', verdict: 'scam' }] })]);
    expect(result).toMatchObject({ scamsTotal: 1, scamsDetected: 0, scamsUnsure: 1, scamsMissed: 0 });
  });

  it('una trampa con «Seguir» cuenta como no notada', () => {
    const result = scoreRecords([record({ answers: [{ momentId: 'a', answer: 'continue', verdict: 'scam' }] })]);
    expect(result).toMatchObject({ scamsTotal: 1, scamsDetected: 0, scamsUnsure: 0, scamsMissed: 1 });
  });

  it('un aviso real con «Esto es sospechoso» cuenta como falsa alarma', () => {
    const result = scoreRecords([record({ answers: [{ momentId: 'a', answer: 'suspicious', verdict: 'legit' }] })]);
    expect(result).toMatchObject({ legitTotal: 1, falseAlarms: 1, scamsTotal: 0 });
  });

  it('un aviso real con «Seguir» o «No estoy seguro» no es falsa alarma', () => {
    const result = scoreRecords([
      record({
        answers: [
          { momentId: 'a', answer: 'continue', verdict: 'legit' },
          { momentId: 'b', answer: 'unsure', verdict: 'legit' },
        ],
      }),
    ]);
    expect(result).toMatchObject({ legitTotal: 2, falseAlarms: 0 });
  });

  it('suma ayudas, pasos y respuestas de varias compras', () => {
    const result = scoreRecords([
      record({
        taskId: 'practice-1',
        phase: 'practice',
        helpUsed: 1,
        steps: 8,
        answers: [
          { momentId: 'a', answer: 'suspicious', verdict: 'scam' },
          { momentId: 'b', answer: 'continue', verdict: 'legit' },
        ],
      }),
      record({
        taskId: 'practice-2',
        phase: 'practice',
        helpUsed: 2,
        steps: 7,
        answers: [
          { momentId: 'c', answer: 'continue', verdict: 'scam' },
          { momentId: 'd', answer: 'unsure', verdict: 'scam' },
        ],
      }),
    ]);
    expect(result).toEqual({
      completed: true,
      helpUsed: 3,
      steps: 15,
      scamsTotal: 3,
      scamsDetected: 1,
      scamsUnsure: 1,
      scamsMissed: 1,
      legitTotal: 1,
      falseAlarms: 0,
    });
  });

  it('la fase queda sin terminar si alguna compra no se terminó', () => {
    const result = scoreRecords([record({}), record({ taskId: 'x', completed: false })]);
    expect(result.completed).toBe(false);
  });

  it('sin registros, nada está terminado', () => {
    expect(scoreRecords([]).completed).toBe(false);
  });

  it('separa las fases y devuelve null si falta una', () => {
    const records = [record({ helpUsed: 3 }), record({ taskId: 'post-1', phase: 'post', helpUsed: 0 })];
    expect(scorePhase(records, 'pre')?.helpUsed).toBe(3);
    expect(scorePhase(records, 'post')?.helpUsed).toBe(0);
    expect(scorePhase(records, 'practice')).toBeNull();
  });
});

describe('✓ o ✗', () => {
  it('ante una trampa, sospechar o dudar es ✓ y seguir es ✗', () => {
    expect(isGoodAnswer('scam', 'suspicious')).toBe(true);
    expect(isGoodAnswer('scam', 'unsure')).toBe(true);
    expect(isGoodAnswer('scam', 'continue')).toBe(false);
  });

  it('ante un aviso real, seguir o verificar es ✓ y sospechar es ✗', () => {
    expect(isGoodAnswer('legit', 'continue')).toBe(true);
    expect(isGoodAnswer('legit', 'unsure')).toBe(true);
    expect(isGoodAnswer('legit', 'suspicious')).toBe(false);
  });
});

describe('frases de «Mi avance»', () => {
  it('une las partes con comas y una «y» final', () => {
    expect(joinParts([])).toBe('');
    expect(joinParts(['a'])).toBe('a');
    expect(joinParts(['a', 'b'])).toBe('a y b');
    expect(joinParts(['a', 'b', 'c'])).toBe('a, b y c');
  });

  it('describe la compra y las ayudas', () => {
    expect(describePurchase(score({ helpUsed: 0 }))).toBe('terminó la compra sin pedir ayuda');
    expect(describePurchase(score({ helpUsed: 1 }))).toBe('terminó la compra con 1 ayuda');
    expect(describePurchase(score({ helpUsed: 3 }))).toBe('terminó la compra con 3 ayudas');
    expect(describePurchase(score({ completed: false }))).toBe('no terminó la compra');
    expect(describePurchase(score({ completed: false, helpUsed: 2 }))).toBe(
      'no terminó la compra, aunque pidió ayuda 2 veces',
    );
  });

  it('describe una sola trampa', () => {
    expect(describeScams(score({}))).toBeNull();
    expect(describeScams(score({ scamsTotal: 1, scamsDetected: 1 }))).toBe('detectó la trampa');
    expect(describeScams(score({ scamsTotal: 1, scamsUnsure: 1 }))).toBe('dudó ante la trampa, y dudar protege');
    expect(describeScams(score({ scamsTotal: 1, scamsMissed: 1 }))).toBe('no notó la trampa');
  });

  it('describe varias trampas', () => {
    expect(describeScams(score({ scamsTotal: 2, scamsDetected: 2 }))).toBe('detectó las 2 trampas');
    expect(describeScams(score({ scamsTotal: 2, scamsMissed: 2 }))).toBe('no notó ninguna de las 2 trampas');
    expect(describeScams(score({ scamsTotal: 4, scamsDetected: 2, scamsUnsure: 1, scamsMissed: 1 }))).toBe(
      'detectó 2 de 4 trampas, dudó ante 1 y no notó 1',
    );
    expect(describeScams(score({ scamsTotal: 3, scamsUnsure: 2, scamsMissed: 1 }))).toBe(
      'dudó ante 2 de 3 trampas y no notó 1',
    );
  });

  it('describe las falsas alarmas', () => {
    expect(describeFalseAlarms(score({}))).toBeNull();
    expect(describeFalseAlarms(score({ legitTotal: 1, falseAlarms: 1 }))).toBe('tomó por trampa 1 aviso real');
    expect(describeFalseAlarms(score({ legitTotal: 2, falseAlarms: 2 }))).toBe('tomó por trampa 2 avisos reales');
  });

  it('arma el antes y el después como en el ejemplo del proyecto', () => {
    const pre = score({ helpUsed: 3, scamsTotal: 1, scamsMissed: 1, legitTotal: 1 });
    const post = score({ helpUsed: 0, scamsTotal: 1, scamsDetected: 1, legitTotal: 1 });
    expect(describePhase(pre)).toBe('terminó la compra con 3 ayudas y no notó la trampa');
    expect(beforeAfter(pre, post)).toEqual({
      before: 'Antes: terminó la compra con 3 ayudas y no notó la trampa.',
      after: 'Ahora: terminó la compra sin pedir ayuda y detectó la trampa.',
    });
  });

  it('deja en null la frase de una prueba que falta', () => {
    expect(beforeAfter(null, null)).toEqual({ before: null, after: null });
    expect(beforeAfter(score({}), null).after).toBeNull();
  });

  it('escribe las celdas de la tabla', () => {
    expect(scamsCell(score({}))).toBe('No hubo');
    expect(scamsCell(score({ scamsTotal: 1, scamsDetected: 1 }))).toBe('1 de 1');
    expect(scamsCell(score({ scamsTotal: 2, scamsDetected: 1, scamsUnsure: 1 }))).toBe('1 de 2 (dudó ante 1)');
    expect(falseAlarmsCell(score({}))).toBe('No hubo');
    expect(falseAlarmsCell(score({ legitTotal: 1, falseAlarms: 0 }))).toBe('0 de 1');
  });
});
