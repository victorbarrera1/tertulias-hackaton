import { guideHintFor } from '../data/index.ts';
import { STEP_NAMES, STEP_ORDER, stepNumber } from '../lib/steps.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import type { StoreStep } from '../types.ts';
import { Dialog } from './Dialog.tsx';
import { ListenButton } from './ListenButton.tsx';

interface HelpDialogProps {
  step: StoreStep;
  goal: string | null;
  onClose: () => void;
}

/** Botón «Ayuda»: muestra y lee qué hacer en el paso actual. */
export function HelpDialog({ step, goal, onClose }: HelpDialogProps) {
  const instruction = guideHintFor(step)?.instruction ?? '';
  useAutoSpeak([instruction], 'help');

  return (
    <Dialog labelledBy="ayuda-titulo" onEscape={onClose}>
      <h2 id="ayuda-titulo" tabIndex={-1} data-autofocus>
        Ayuda
      </h2>
      <p className="soft">
        Usted está en el paso {stepNumber(step)} de {STEP_ORDER.length}: {STEP_NAMES[step]}.
      </p>
      <p className="help__text">{instruction}</p>
      {goal && (
        <p>
          <strong>Su tarea:</strong> {goal}
        </p>
      )}
      <div className="btn-stack">
        <ListenButton id="help" texts={[instruction]} className="btn btn--secondary btn--wide" />
        <button type="button" className="btn btn--wide" onClick={onClose}>
          Entendido, volver a la compra
        </button>
      </div>
    </Dialog>
  );
}
