import { useEffect, useRef, useState } from 'react';
import { uiTexts } from '../data/index.ts';
import { speakAll, stopSpeaking } from '../lib/speech.ts';
import { useCanSpeak, useSpeakingId } from '../lib/useSpeech.ts';
import { Dialog } from './Dialog.tsx';

interface MicConsentProps {
  /** Hablar con Javiera, con micrófono. */
  onAccept: () => void;
  /** No usar a la agente: buscar en el aparato, sin enviar nada. */
  onDecline: () => void;
}

const LISTEN_ID = 'mic-consent';

/**
 * Aviso antes de hablar con la agente, en dos pasos cortos que caben en la pantalla sin deslizar:
 *   1. Las instrucciones: un texto breve y un botón grande para escucharlas.
 *   2. Al terminar el audio, la pregunta: «¿Empezamos?».
 * El micrófono se enciende solo cuando la persona toca «Sí»: el consentimiento es un acto de ella.
 */
export function MicConsent({ onAccept, onDecline }: MicConsentProps) {
  const { title, short, audioIntro, audioEnd, startTitle, startHint } = uiTexts.mic;
  const spoken = [audioIntro, short, audioEnd];
  const [step, setStep] = useState<'instrucciones' | 'empezar'>('instrucciones');
  const canListen = useCanSpeak(spoken);
  const listening = useSpeakingId() === LISTEN_ID;
  /** La persona detuvo el audio a mano: no se pasa sola al paso siguiente. */
  const stoppedByHand = useRef(false);
  const open = useRef(true);

  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
      stopSpeaking();
    };
  }, []);

  const listen = () => {
    if (listening) {
      stoppedByHand.current = true;
      stopSpeaking();
      return;
    }
    stoppedByHand.current = false;
    void speakAll(spoken, LISTEN_ID).then(() => {
      // Al terminar el audio, la pantalla pasa sola a la pregunta.
      if (open.current && !stoppedByHand.current) setStep('empezar');
    });
  };

  const next = () => {
    stoppedByHand.current = true;
    stopSpeaking();
    setStep('empezar');
  };

  return (
    <Dialog labelledBy="mic-titulo" onEscape={onDecline} resetKey={step} className="consent">
      {step === 'instrucciones' ? (
        <>
          <h2 id="mic-titulo" tabIndex={-1} data-autofocus>
            {title}
          </h2>
          <p>{short}</p>
          <div className="btn-stack">
            {canListen && (
              <button type="button" className="btn btn--wide btn--big" onClick={listen}>
                <span aria-hidden="true">{listening ? '⏹' : '🔊'}</span>
                {listening ? 'Detener el audio' : 'Escuchar las instrucciones'}
              </button>
            )}
            <button type="button" className={canListen ? 'btn btn--secondary btn--wide' : 'btn btn--wide btn--big'} onClick={next}>
              {canListen ? 'Continuar sin escuchar' : 'Continuar'}
            </button>
            <button type="button" className="link-button" onClick={onDecline}>
              Prefiero escribir
            </button>
          </div>
        </>
      ) : (
        <>
          <h2 id="mic-titulo" tabIndex={-1} data-autofocus>
            {startTitle}
          </h2>
          <p>{startHint}</p>
          <div className="btn-stack">
            <button type="button" className="btn btn--wide btn--big" onClick={onAccept}>
              <span aria-hidden="true">🎙</span>
              Sí, hablar con la agente
            </button>
            <button type="button" className="link-button" onClick={onDecline}>
              Prefiero escribir
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
