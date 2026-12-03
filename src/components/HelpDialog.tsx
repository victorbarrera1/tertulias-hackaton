import { uiTexts } from '../data/index.ts';
import type { Screen } from '../types.ts';
import { Dialog } from './Dialog.tsx';
import { ListenButton } from './ListenButton.tsx';

interface HelpDialogProps {
  screen: Screen;
  onClose: () => void;
}

/** Botón «Ayuda»: muestra y lee qué hacer en la pantalla actual. */
export function HelpDialog({ screen, onClose }: HelpDialogProps) {
  const text = uiTexts.help[screen];

  return (
    <Dialog labelledBy="ayuda-titulo" onEscape={onClose}>
      <h2 id="ayuda-titulo" tabIndex={-1} data-autofocus>
        Ayuda
      </h2>
      <p className="help__text">{text}</p>
      <p className="soft">No hay apuro. Puede tomarse el tiempo que necesite.</p>
      <div className="btn-stack">
        <ListenButton id="help" texts={[text]} className="btn btn--secondary btn--wide" />
        <button type="button" className="btn btn--wide" onClick={onClose}>
          Entendido, volver
        </button>
      </div>
    </Dialog>
  );
}
