import { uiTexts } from '../data/index.ts';
import { Dialog } from './Dialog.tsx';
import { ListenButton } from './ListenButton.tsx';

interface MicConsentProps {
  onAccept: () => void;
  onDecline: () => void;
}

/**
 * Consentimiento antes de encender el micrófono (Ley 21.719, artículo 12):
 * previo, informado, específico y con un acto afirmativo. «No» tiene el mismo tamaño que «Sí».
 */
export function MicConsent({ onAccept, onDecline }: MicConsentProps) {
  const { title, line1, line2, line3, line4 } = uiTexts.mic;

  return (
    <Dialog labelledBy="mic-titulo" onEscape={onDecline}>
      <h2 id="mic-titulo" tabIndex={-1} data-autofocus>
        {title}
      </h2>
      <p>{line1}</p>
      <p>
        <strong>{line2}</strong>
      </p>
      <p>{line3}</p>
      <p>{line4}</p>
      <div className="btn-stack">
        <button type="button" className="btn btn--wide btn--big" onClick={onAccept}>
          Sí, usar el micrófono
        </button>
        <button type="button" className="btn btn--secondary btn--wide btn--big" onClick={onDecline}>
          No, prefiero escribir
        </button>
        <ListenButton
          id="mic-consent"
          texts={[title, line1, line2, line3, line4]}
          label="Escuchar esta explicación"
          className="btn btn--secondary btn--wide"
        />
      </div>
    </Dialog>
  );
}
