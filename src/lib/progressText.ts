import type { PhaseScore } from '../types.ts';

// Convierte el puntaje en frases simples para «Mi avance».
// Ejemplo: «Antes: terminó la compra con 3 ayudas y no notó la trampa.»

/** Une frases con comas y una «y» final. */
export function joinParts(parts: string[]): string {
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;
}

export function describePurchase(score: PhaseScore): string {
  const { completed, helpUsed } = score;
  if (completed) {
    if (helpUsed === 0) return 'terminó la compra sin pedir ayuda';
    return helpUsed === 1 ? 'terminó la compra con 1 ayuda' : `terminó la compra con ${helpUsed} ayudas`;
  }
  if (helpUsed === 0) return 'no terminó la compra';
  return helpUsed === 1
    ? 'no terminó la compra, aunque pidió ayuda 1 vez'
    : `no terminó la compra, aunque pidió ayuda ${helpUsed} veces`;
}

export function describeScams(score: PhaseScore): string | null {
  const { scamsTotal: total, scamsDetected: detected, scamsUnsure: unsure, scamsMissed: missed } = score;
  if (total === 0) return null;

  if (total === 1) {
    if (detected === 1) return 'detectó la trampa';
    if (unsure === 1) return 'dudó ante la trampa, y dudar protege';
    return 'no notó la trampa';
  }

  if (detected === total) return `detectó las ${total} trampas`;
  if (missed === total) return `no notó ninguna de las ${total} trampas`;
  if (unsure === total) return `dudó ante las ${total} trampas, y dudar protege`;

  const parts: string[] = [];
  if (detected > 0) parts.push(`detectó ${detected} de ${total} trampas`);
  if (unsure > 0) parts.push(detected > 0 ? `dudó ante ${unsure}` : `dudó ante ${unsure} de ${total} trampas`);
  if (missed > 0) parts.push(`no notó ${missed}`);
  return joinParts(parts);
}

export function describeFalseAlarms(score: PhaseScore): string | null {
  if (score.falseAlarms === 0) return null;
  return score.falseAlarms === 1
    ? 'tomó por trampa 1 aviso real'
    : `tomó por trampa ${score.falseAlarms} avisos reales`;
}

/** Frase completa de una fase, en minúscula y sin punto final. */
export function describePhase(score: PhaseScore): string {
  const parts = [describePurchase(score), describeScams(score), describeFalseAlarms(score)].filter(
    (part): part is string => part !== null,
  );
  return joinParts(parts);
}

export interface BeforeAfter {
  before: string | null;
  after: string | null;
}

/** Las dos frases de «Mi avance». Cada una es null si falta esa prueba. */
export function beforeAfter(pre: PhaseScore | null, post: PhaseScore | null): BeforeAfter {
  return {
    before: pre ? `Antes: ${describePhase(pre)}.` : null,
    after: post ? `Ahora: ${describePhase(post)}.` : null,
  };
}

/** «1 de 1», o «1 de 2 (dudó ante 1)». */
export function scamsCell(score: PhaseScore): string {
  if (score.scamsTotal === 0) return 'No hubo';
  const base = `${score.scamsDetected} de ${score.scamsTotal}`;
  return score.scamsUnsure > 0 ? `${base} (dudó ante ${score.scamsUnsure})` : base;
}

export function falseAlarmsCell(score: PhaseScore): string {
  if (score.legitTotal === 0) return 'No hubo';
  return `${score.falseAlarms} de ${score.legitTotal}`;
}
