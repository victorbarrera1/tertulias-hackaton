import { useState } from 'react';
import { durationText, nextAttemptNumber, nextPersonNumber, summaryText, totalHelp } from '../lib/attempts.ts';
import { purchaseSummary, type PurchaseRecord } from '../lib/guide.ts';
import type { AgeRange, Attempt, AttemptMode } from '../types.ts';
import { ViewTitle } from './ViewTitle.tsx';

const AGE_RANGES: AgeRange[] = ['60 a 69', '70 a 79', '80 o más'];

export interface TestStart {
  person: number;
  attempt: number;
  ageRange: AgeRange;
  mode: AttemptMode;
}

interface TestSheetProps {
  attempts: Attempt[];
  /** Compras guiadas anotadas en este aparato. */
  purchases: PurchaseRecord[];
  onStart: (start: TestStart) => void;
  onClear: () => void;
  onBack: () => void;
}

/**
 * Hoja de prueba, para el equipo. Anota por cada intento: tiempo, ayudas y si terminó.
 * Sin nombres: solo un rango de edad. Antes de empezar se pide el consentimiento.
 */
export function TestSheet({ attempts, purchases, onStart, onClear, onBack }: TestSheetProps) {
  const lastPerson = attempts.length > 0 ? attempts[attempts.length - 1].person : null;
  const lastRange = attempts.length > 0 ? attempts[attempts.length - 1].ageRange : null;
  const [agreed, setAgreed] = useState(false);
  const [who, setWho] = useState<'nueva' | 'misma'>(lastPerson === null ? 'nueva' : 'misma');
  const [ageRange, setAgeRange] = useState<AgeRange>(lastRange ?? '70 a 79');
  const [mode, setMode] = useState<AttemptMode>('texto');
  const [copied, setCopied] = useState(false);

  const samePerson = who === 'misma' && lastPerson !== null;
  const person = samePerson ? lastPerson : nextPersonNumber(attempts);
  const attempt = nextAttemptNumber(attempts, person);
  const lines = summaryText(attempts);

  const copy = async () => {
    const rows = attempts.map(
      (item) =>
        `Persona ${item.person} (${item.ageRange}), intento ${item.attempt}, ${item.mode}: ${durationText(item.seconds)}, ` +
        `${item.humanHelp} ayudas de otra persona, ${item.helpUsed} veces el botón Ayuda, ` +
        `${item.completed ? 'abrió el enlace de la tienda' : 'no terminó'}${item.completed && !item.choseCheapest ? ' (no era el menor precio)' : ''}.`,
    );
    try {
      await navigator.clipboard.writeText([...lines, '', ...rows].join('\n'));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <ViewTitle docTitle="Hoja de prueba">Hoja de prueba</ViewTitle>
      <p className="lead">Para el equipo. Mide si una persona mayor llega sola a la opción más barata.</p>
      <p className="notice">
        No anote nombres ni otros datos de la persona. Solo el rango de edad. Todo queda en este aparato.
      </p>

      <section aria-labelledby="t-nuevo" className="section card stack">
        <h2 id="t-nuevo">Nuevo intento</h2>

        {lastPerson !== null && (
          <fieldset className="fieldset">
            <legend className="label">¿Quién hace el intento?</legend>
            <label className="choice">
              <input type="radio" name="quien" checked={who === 'misma'} onChange={() => setWho('misma')} />
              <span>La misma persona de recién (persona {lastPerson})</span>
            </label>
            <label className="choice">
              <input type="radio" name="quien" checked={who === 'nueva'} onChange={() => setWho('nueva')} />
              <span>Una persona nueva</span>
            </label>
          </fieldset>
        )}

        {!samePerson && (
          <fieldset className="fieldset">
            <legend className="label">Rango de edad</legend>
            {AGE_RANGES.map((range) => (
              <label key={range} className="choice">
                <input type="radio" name="edad" checked={ageRange === range} onChange={() => setAgeRange(range)} />
                <span>{range} años</span>
              </label>
            ))}
          </fieldset>
        )}

        <fieldset className="fieldset">
          <legend className="label">¿Cómo va a buscar?</legend>
          <label className="choice">
            <input type="radio" name="modo" checked={mode === 'texto'} onChange={() => setMode('texto')} />
            <span>Escribiendo o tocando</span>
          </label>
          <label className="choice">
            <input type="radio" name="modo" checked={mode === 'voz'} onChange={() => setMode('voz')} />
            <span>Hablando con Javiera</span>
          </label>
        </fieldset>

        <label className="choice">
          <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
          <span>
            <strong>La persona aceptó participar.</strong> Le expliqué que es una prueba de la página, que no se anota
            su nombre y que puede parar cuando quiera.
          </span>
        </label>

        <p>
          Tarea para decirle: <strong>«¿Qué productos puede comparar aquí? Busque un hervidor y llegue a la tienda
          donde cuesta menos».</strong> No dé más pistas.
        </p>
        <button
          type="button"
          className="btn btn--wide btn--big"
          disabled={!agreed}
          onClick={() =>
            onStart({ person, attempt, ageRange: samePerson && lastRange ? lastRange : ageRange, mode })
          }
        >
          Empezar: persona {person}, intento {attempt}
        </button>
        {!agreed && <p className="soft">Para empezar, marque que la persona aceptó participar.</p>}
      </section>

      <section aria-labelledby="t-resultado" className="section">
        <h2 id="t-resultado">Resultado</h2>
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p className="soft">
          Meta del equipo: de 3 personas, al menos 2 abren el enlace del menor precio publicado sin pedir ayuda a otra
          persona, en menos de 5 minutos. Con empate, cualquiera de las opciones empatadas cuenta.
        </p>

        {attempts.length > 0 && (
          <div className="table-wrap">
            <table className="compare">
              <caption className="sr-only">Intentos anotados</caption>
              <thead>
                <tr>
                  <th scope="col">Persona</th>
                  <th scope="col">Intento</th>
                  <th scope="col">Tiempo</th>
                  <th scope="col">Ayudas</th>
                  <th scope="col">¿Abrió el enlace?</th>
                </tr>
              </thead>
              <tbody>
                {attempts.map((item) => (
                  <tr key={`${item.person}-${item.attempt}`}>
                    <th scope="row">
                      {item.person} ({item.ageRange})
                    </th>
                    <td>
                      {item.attempt} ({item.mode})
                    </td>
                    <td>{durationText(item.seconds)}</td>
                    <td>
                      {totalHelp(item)}
                      <span className="sr-only"> en total</span> ({item.humanHelp} de otra persona)
                    </td>
                    <td>
                      {item.completed ? (item.choseCheapest ? '✓ Sí, al menor precio' : '✓ Sí, a otra opción') : '✗ No'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="t-compras" className="section">
        <h2 id="t-compras">Compras guiadas</h2>
        {purchaseSummary(purchases).map((line) => (
          <p key={line}>{line}</p>
        ))}
        <p className="soft">
          Son tres medidas distintas: salir por el enlace, lo que la persona informa y la confirmación de la tienda. La
          tercera solo existe en la tienda de prueba.
        </p>
      </section>

      <div className="btn-stack">
        {attempts.length > 0 && (
          <>
            <button type="button" className="btn btn--secondary btn--wide" onClick={() => void copy()}>
              Copiar el resultado como texto
            </button>
            <p aria-live="polite" className="cleared">
              {copied ? '✓ Copiado. Péguelo en el one pager.' : ''}
            </p>
            <button type="button" className="btn btn--secondary btn--wide" onClick={onClear}>
              Borrar todos los intentos
            </button>
          </>
        )}
        <button type="button" className="btn btn--secondary btn--wide" onClick={onBack} data-focus-fallback>
          Volver al inicio
        </button>
      </div>
    </>
  );
}
