import { stopSpeaking } from '../lib/speech.ts';

interface VoiceToggleProps {
  checked: boolean;
  onChange: (value: boolean) => void;
}

/** La persona decide si la app lee sola las instrucciones. El texto siempre queda en pantalla. */
export function VoiceToggle({ checked, onChange }: VoiceToggleProps) {
  return (
    <label className="choice">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => {
          if (!event.target.checked) stopSpeaking();
          onChange(event.target.checked);
        }}
      />
      <span>
        <strong>Leer las instrucciones en voz alta</strong>
        <br />
        Si lo desmarca, igual puede tocar «Escuchar» cuando quiera. Si usa un lector de pantalla, desmárquelo.
      </span>
    </label>
  );
}
