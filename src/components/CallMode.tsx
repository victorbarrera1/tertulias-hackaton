import { useState } from 'react';
import { ViewTitle } from './ViewTitle.tsx';

/** Las 3 preguntas de sí o no del modo llamada. */
const QUESTIONS = ['¿Le pidieron un código o una clave?', '¿Le pidieron transferir dinero?', '¿Lo están apurando?'];

const ADVICE_YES = 'Corte y llame usted al número oficial';
const ADVICE_NO = 'Igual, ante la duda, corte y llame usted al número oficial';

const SOURCE_URL = 'https://www.chileatiende.gob.cl/fichas/81544-campana-mas-vale-prevenir';

interface CallModeProps {
  onMenu: () => void;
}

/**
 * «Me están llamando ahora». Sirve para una llamada real, por eso no lleva la
 * franja de práctica. Son 3 preguntas, una a la vez, con botones grandes.
 * Nunca dice que una llamada es confiable: si todas las respuestas son «No»,
 * igual recomienda cortar y llamar al número oficial.
 * No usa voz: la persona puede estar con el teléfono en la oreja.
 */
export function CallMode({ onMenu }: CallModeProps) {
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<'yes' | 'no' | null>(null);

  const restart = () => {
    setIndex(0);
    setResult(null);
  };

  return (
    <>
      <div className="strip strip--call" role="region" aria-label="Aviso">
        <p className="strip__text">
          <span aria-hidden="true">📞 </span>
          Ayuda para una llamada. Esto no es práctica.
        </p>
      </div>

      <main className="page stack">
        {result === null ? (
          <>
            <p className="call__where">
              Me están llamando ahora · Pregunta {index + 1} de {QUESTIONS.length}
            </p>
            <ViewTitle key={`pregunta-${index}`} docTitle="Me están llamando ahora">
              {QUESTIONS[index]}
            </ViewTitle>
            <div className="btn-stack">
              <button type="button" className="btn btn--wide btn--big" onClick={() => setResult('yes')}>
                Sí
              </button>
              <button
                type="button"
                className="btn btn--wide btn--big"
                onClick={() => {
                  if (index < QUESTIONS.length - 1) setIndex(index + 1);
                  else setResult('no');
                }}
              >
                No
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="call__where">Me están llamando ahora · Qué hacer</p>
            <ViewTitle key="consejo" docTitle="Qué hacer con la llamada">
              {result === 'yes' ? ADVICE_YES : ADVICE_NO}
            </ViewTitle>
            <ul className="call__steps card">
              <li>
                <strong>Corte la llamada.</strong> No pasa nada por cortar.
              </li>
              <li>
                <strong>Busque usted el número oficial.</strong> Está en su tarjeta, en una boleta o en la página
                oficial de la empresa. No use un número que le den en la llamada.
              </li>
              <li>
                <strong>No entregue claves ni códigos por teléfono,</strong> aunque la persona diga que llama de su
                banco.
              </li>
              <li>
                <strong>Si ya entregó una clave o un dato,</strong> llame de inmediato a su banco.
              </li>
            </ul>
            <p className="soft">
              Basado en recomendaciones de:{' '}
              <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer">
                ChileAtiende
                <span className="sr-only"> (se abre en otra pestaña)</span>
              </a>
              .
            </p>
          </>
        )}

        <div className="btn-stack section">
          {(index > 0 || result !== null) && (
            <button type="button" className="btn btn--secondary btn--wide" onClick={restart}>
              Empezar las preguntas de nuevo
            </button>
          )}
          <button type="button" className="btn btn--secondary btn--wide" onClick={onMenu}>
            <span aria-hidden="true">←</span>
            Volver al menú
          </button>
        </div>
      </main>
    </>
  );
}
