import type { Answer, Phase, PhaseScore, TaskRecord, Verdict } from '../types.ts';

// Reglas de puntaje:
//   Trampa + «Esto es sospechoso»  → scamsDetected
//   Trampa + «No estoy seguro»     → scamsUnsure (conducta segura)
//   Trampa + «Seguir»              → scamsMissed
//   Aviso real + «Esto es sospechoso» → falseAlarms

/**
 * ¿La respuesta fue una conducta segura o acertada? Decide entre ✓ y ✗.
 * Ante la duda, verificar es una buena respuesta: «No estoy seguro» siempre es ✓.
 */
export function isGoodAnswer(verdict: Verdict, answer: Answer): boolean {
  if (verdict === 'scam') return answer !== 'continue';
  return answer !== 'suspicious';
}

/** Suma los registros de una o más compras. */
export function scoreRecords(records: TaskRecord[]): PhaseScore {
  const score: PhaseScore = {
    completed: records.length > 0 && records.every((record) => record.completed),
    helpUsed: 0,
    steps: 0,
    scamsTotal: 0,
    scamsDetected: 0,
    scamsUnsure: 0,
    scamsMissed: 0,
    legitTotal: 0,
    falseAlarms: 0,
  };

  for (const record of records) {
    score.helpUsed += record.helpUsed;
    score.steps += record.steps;
    for (const { verdict, answer } of record.answers) {
      if (verdict === 'scam') {
        score.scamsTotal += 1;
        if (answer === 'suspicious') score.scamsDetected += 1;
        else if (answer === 'unsure') score.scamsUnsure += 1;
        else score.scamsMissed += 1;
      } else {
        score.legitTotal += 1;
        if (answer === 'suspicious') score.falseAlarms += 1;
      }
    }
  }
  return score;
}

/** Puntaje de una fase. Devuelve null si la persona todavía no hizo esa fase. */
export function scorePhase(records: TaskRecord[], phase: Phase): PhaseScore | null {
  const own = records.filter((record) => record.phase === phase);
  return own.length === 0 ? null : scoreRecords(own);
}
