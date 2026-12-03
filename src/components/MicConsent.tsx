import { uiTexts } from '../data/index.ts';
import { Dialog } from './Dialog.tsx';
import { ListenButton } from './ListenButton.tsx';

interface MicConsentProps {
  /** Hablar con Javiera, con micrófono. */
  onAccept: () => void;
  /** Escribirle a Javiera, sin micrófono. El mensaje también viaja al proveedor. */
  onWrite: () => void;
  /** No usar a Javiera: buscar en el aparato, sin enviar nada. */
  onDecline: () => void;
}

/**
 * Consentimiento antes de encender el micrófono o de escribirle a la asistente:
 * previo, informado, específico y con un acto afirmativo. Las tres opciones tienen el mismo tamaño.
 */
export function MicConsent({ onAccept, onWrite, onDecline }: MicConsentProps) {
  const { title, line1, line2, line3, line4, line5 } = uiTexts.mic;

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
      <p>{line5}</p>
      <div className="btn-stack">
        <button type="button" className="btn btn--wide btn--big" onClick={onAccept}>
          Sí, usar el micrófono
        </button>
        <button type="button" className="btn btn--secondary btn--wide btn--big" onClick={onWrite}>
          Escribirle a Javiera, sin micrófono
        </button>
        <button type="button" className="btn btn--secondary btn--wide btn--big" onClick={onDecline}>
          No, prefiero buscar sin Javiera
        </button>
        <ListenButton
          id="mic-consent"
          texts={[title, line1, line2, line3, line4, line5]}
          label="Escuchar esta explicación"
          className="btn btn--secondary btn--wide"
        />
      </div>
    </Dialog>
  );
}
