import type { Attempt } from '../types.ts';

// Hoja de la prueba con personas mayores. Mide la hipótesis del equipo:
// de 3 personas, al menos 2 encuentran la opción más barata y la compran en la página
// sin pedir ayuda, en menos de 5 minutos. Y en el segundo intento piden menos ayuda.
//
// Qué mide de verdad: que la persona compró en la página, con el permiso de la familia, la opción
// de menor precio publicado. La compra es de prueba: no acredita un pedido real ni un ahorro.

export const GOAL_SECONDS = 5 * 60;

/** «2 min 05 s». */
export function durationText(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return minutes === 0 ? `${rest} s` : `${minutes} min ${String(rest).padStart(2, '0')} s`;
}

/** Ayuda total de un intento: la de la página más la de otra persona. */
export function totalHelp(attempt: Attempt): number {
  return attempt.helpUsed + attempt.humanHelp;
}

/** El intento cumple la meta: compró la opción de menor precio publicado, sola y a tiempo. */
export function meetsGoal(attempt: Attempt): boolean {
  return attempt.completed && attempt.choseCheapest && attempt.humanHelp === 0 && attempt.seconds < GOAL_SECONDS;
}

export interface TestSummary {
  people: number;
  /** Personas con al menos un intento que cumple la meta. */
  peopleMeetingGoal: number;
  /** Personas con 2 o más intentos. */
  peopleWithSecondAttempt: number;
  /** De ellas, cuántas pidieron menos ayuda en el segundo intento que en el primero. */
  peopleNeedingLessHelp: number;
  /** De ellas, cuántas no pidieron ayuda en ninguno de los dos. */
  peopleWithNoHelpBothTimes: number;
}

export function summarize(attempts: Attempt[]): TestSummary {
  const byPerson = new Map<number, Attempt[]>();
  for (const attempt of attempts) {
    byPerson.set(attempt.person, [...(byPerson.get(attempt.person) ?? []), attempt]);
  }
  let peopleMeetingGoal = 0;
  let peopleWithSecondAttempt = 0;
  let peopleNeedingLessHelp = 0;
  let peopleWithNoHelpBothTimes = 0;
  for (const list of byPerson.values()) {
    const ordered = [...list].sort((a, b) => a.attempt - b.attempt);
    if (ordered.some(meetsGoal)) peopleMeetingGoal += 1;
    if (ordered.length >= 2) {
      peopleWithSecondAttempt += 1;
      const first = totalHelp(ordered[0]);
      const second = totalHelp(ordered[1]);
      if (second < first) peopleNeedingLessHelp += 1;
      else if (first === 0 && second === 0) peopleWithNoHelpBothTimes += 1;
    }
  }
  return {
    people: byPerson.size,
    peopleMeetingGoal,
    peopleWithSecondAttempt,
    peopleNeedingLessHelp,
    peopleWithNoHelpBothTimes,
  };
}

/** El resultado en palabras, tal como se puede copiar al one pager. No adorna nada. */
export function summaryText(attempts: Attempt[]): string[] {
  if (attempts.length === 0) return ['Todavía no hay intentos anotados.'];
  const summary = summarize(attempts);
  const lines = [
    `${summary.peopleMeetingGoal} de ${summary.people} personas compraron la opción de menor precio publicado, sin pedir ayuda a otra persona, en menos de 5 minutos.`,
    'La compra es de prueba: mide que la persona completó la compra en la página, no un pedido real ni un ahorro.',
  ];
  if (summary.peopleWithSecondAttempt > 0) {
    lines.push(
      `${summary.peopleNeedingLessHelp} de ${summary.peopleWithSecondAttempt} personas pidieron menos ayuda en el segundo intento que en el primero.`,
    );
    if (summary.peopleWithNoHelpBothTimes > 0) {
      lines.push(`${summary.peopleWithNoHelpBothTimes} no pidieron ayuda en ninguno de los dos intentos.`);
    }
  } else {
    lines.push('Nadie hizo un segundo intento todavía.');
  }
  return lines;
}

/** Siguiente número de intento para una persona. */
export function nextAttemptNumber(attempts: Attempt[], person: number): number {
  return attempts.filter((attempt) => attempt.person === person).length + 1;
}

/** Siguiente número de persona. */
export function nextPersonNumber(attempts: Attempt[]): number {
  return attempts.reduce((max, attempt) => Math.max(max, attempt.person), 0) + 1;
}
