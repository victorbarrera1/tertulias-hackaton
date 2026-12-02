import { speakAll, stopSpeaking } from '../lib/speech.ts';
import { useCanSpeak, useSpeakingId } from '../lib/useSpeech.ts';

interface ListenButtonProps {
  /** Identifica esta lectura, para saber si es la que está sonando. */
  id: string;
  texts: string[];
  label?: string;
  /** Texto del botón mientras la voz suena. */
  stopLabel?: string;
  className?: string;
}

/**
 * Botón «Escuchar». Mientras la voz suena, el mismo botón dice «Detener la voz».
 * Si el aparato no tiene ninguna voz, el botón no aparece y no hay errores.
 */
export function ListenButton({
  id,
  texts,
  label = 'Escuchar',
  stopLabel = 'Detener la voz',
  className = 'btn btn--secondary',
}: ListenButtonProps) {
  const available = useCanSpeak(texts);
  const speaking = useSpeakingId() === id;

  if (!available) return null;

  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (speaking) stopSpeaking();
        else void speakAll(texts, id);
      }}
    >
      <span aria-hidden="true">{speaking ? '⏹' : '🔊'}</span>
      {speaking ? stopLabel : label}
    </button>
  );
}
