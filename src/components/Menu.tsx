import { PracticeStrip } from './PracticeStrip.tsx';
import { ViewTitle } from './ViewTitle.tsx';
import { VoiceToggle } from './VoiceToggle.tsx';

interface MenuProps {
  /** Compras ya hechas y compras en total. */
  doneCount: number;
  totalCount: number;
  voiceAuto: boolean;
  onVoiceAuto: (value: boolean) => void;
  onStart: () => void;
  onProgress: () => void;
  /** Solo si el modo llamada está construido. */
  onCall?: () => void;
}

/** Menú principal: «Empezar», «Mi avance» y «Me están llamando ahora». */
export function Menu({ doneCount, totalCount, voiceAuto, onVoiceAuto, onStart, onProgress, onCall }: MenuProps) {
  const allDone = doneCount >= totalCount;
  const started = doneCount > 0;

  let startLabel = 'Empezar';
  let startHint = `Son ${totalCount} compras de práctica.`;
  if (allDone) {
    startLabel = 'Practicar de nuevo';
    startHint = `Ya hizo las ${totalCount} compras. Puede empezar otra vez.`;
  } else if (started) {
    startLabel = 'Continuar';
    startHint = `Le toca la compra ${doneCount + 1} de ${totalCount}.`;
  }

  return (
    <>
      <PracticeStrip />
      <main className="page stack">
        <ViewTitle docTitle="Menú">¿Qué quiere hacer?</ViewTitle>

        <div className="btn-stack">
          <button type="button" className="btn btn--wide btn--big menu__btn" onClick={onStart}>
            <span className="menu__icon" aria-hidden="true">
              🛒
            </span>
            <span className="menu__text">
              <span className="menu__label">{startLabel}</span>
              <span className="menu__hint">{startHint}</span>
            </span>
          </button>
          <button type="button" className="btn btn--secondary btn--wide btn--big menu__btn" onClick={onProgress}>
            <span className="menu__icon" aria-hidden="true">
              📈
            </span>
            <span className="menu__text">
              <span className="menu__label">Mi avance</span>
              <span className="menu__hint">Cómo le fue antes y después de practicar.</span>
            </span>
          </button>
          {onCall && (
            <button type="button" className="btn btn--secondary btn--wide btn--big menu__btn" onClick={onCall}>
              <span className="menu__icon" aria-hidden="true">
                📞
              </span>
              <span className="menu__text">
                <span className="menu__label">Me están llamando ahora</span>
                <span className="menu__hint">3 preguntas para saber qué hacer con una llamada.</span>
              </span>
            </button>
          )}
        </div>

        <VoiceToggle checked={voiceAuto} onChange={onVoiceAuto} />
      </main>
    </>
  );
}
