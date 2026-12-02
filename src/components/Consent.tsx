import { uiTexts } from '../data/index.ts';
import { ListenButton } from './ListenButton.tsx';
import { PracticeStrip } from './PracticeStrip.tsx';
import { ViewTitle } from './ViewTitle.tsx';
import { VoiceToggle } from './VoiceToggle.tsx';

interface ConsentProps {
  voiceAuto: boolean;
  onVoiceAuto: (value: boolean) => void;
  onAccept: () => void;
}

/** Primera pantalla: qué va a pasar, que todo es práctica y que no se guardan datos personales. */
export function Consent({ voiceAuto, onVoiceAuto, onAccept }: ConsentProps) {
  const { welcome, what, practice, data } = uiTexts.consent;

  return (
    <>
      <PracticeStrip />
      <main className="page stack">
        <ViewTitle docTitle="Bienvenida">Tienda Escuela</ViewTitle>
        <p className="lead">{welcome}</p>

        <ul className="info-list" role="list">
          <li className="card">
            <span className="info-list__icon" aria-hidden="true">
              🛒
            </span>
            <span>
              <strong>Qué va a pasar.</strong> {what}
            </span>
          </li>
          <li className="card">
            <span className="info-list__icon" aria-hidden="true">
              🎓
            </span>
            <span>
              <strong>Nada es real.</strong> {practice}
            </span>
          </li>
          <li className="card">
            <span className="info-list__icon" aria-hidden="true">
              🔒
            </span>
            <span>
              <strong>Sus datos.</strong> {data}
            </span>
          </li>
        </ul>

        <VoiceToggle checked={voiceAuto} onChange={onVoiceAuto} />

        <div className="btn-stack">
          <ListenButton
            id="consent"
            texts={[welcome, what, practice, data]}
            label="Escuchar esta explicación"
            className="btn btn--secondary btn--wide"
          />
          <button type="button" className="btn btn--wide btn--big" onClick={onAccept}>
            Sí, quiero practicar
          </button>
        </div>
      </main>
    </>
  );
}
