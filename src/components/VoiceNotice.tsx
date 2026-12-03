import { uiTexts } from '../data/index.ts';
import { ListenButton } from './ListenButton.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface VoiceNoticeProps {
  /** «voz»: va a hablar. «texto»: va a escribirle a Javiera. */
  mode: 'voz' | 'texto';
  onAccept: () => void;
  /** Seguir sin Javiera: buscar escribiendo, en este aparato. */
  onLocal: () => void;
  onBack: () => void;
}

/**
 * El aviso antes de usar a Javiera por primera vez: quién procesa la voz o el mensaje, para qué y
 * cuánto se guarda. Una sola cosa por pantalla. Solo después de «Aceptar», el navegador pide el
 * micrófono y algo viaja al proveedor.
 */
export function VoiceNotice({ mode, onAccept, onLocal, onBack }: VoiceNoticeProps) {
  const text = mode === 'voz' ? uiTexts.mic.notice : uiTexts.mic.writeNote;
  return (
    <>
      <div className="screen-body">
        <ViewTitle key={`aviso-${mode}`} docTitle="Antes de conversar" className="q">
          {mode === 'voz' ? 'Antes de conversar' : 'Antes de escribirle'}
        </ViewTitle>
        <p className="lead">{text}</p>
        <p className="elder-hint">
          {uiTexts.mic.revoke}{' '}
          <ListenButton id={`aviso-${mode}`} texts={[text, uiTexts.mic.revoke]} label="Escuchar" stopLabel="Detener" className="link-inline" />
        </p>
      </div>
      <div className="screen-actions">
        <button type="button" className="yes" onClick={onAccept}>
          {mode === 'voz' ? 'Aceptar y conversar' : 'Aceptar y escribirle'}
        </button>
        <button type="button" className="no" onClick={onLocal}>
          Buscar sin Javiera
        </button>
        <div className="quiet-row">
          <button type="button" className="link-quiet" onClick={onBack}>
            Volver al inicio
          </button>
        </div>
      </div>
    </>
  );
}
