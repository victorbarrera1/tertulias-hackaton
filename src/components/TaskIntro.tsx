import { uiTexts } from '../data/index.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import type { Task } from '../types.ts';
import { ListenButton } from './ListenButton.tsx';
import { PracticeStrip } from './PracticeStrip.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface TaskIntroProps {
  task: Task;
  /** Número de esta compra, desde 1. */
  number: number;
  total: number;
  /** Repetición para la demostración: esta compra no cambia el avance guardado. */
  replay?: boolean;
  onStart: () => void;
  onMenu: () => void;
}

/** Antes de cada compra: cuál es la tarea y si lleva guía o no. */
export function TaskIntro({ task, number, total, replay = false, onStart, onMenu }: TaskIntroProps) {
  const intro = uiTexts.taskIntros[task.id] ?? '';
  useAutoSpeak([intro], 'intro');

  return (
    <>
      <PracticeStrip />
      <main className="page stack">
        <ViewTitle docTitle={`Compra ${number} de ${total}`}>
          Compra {number} de {total}: {task.guided ? 'con guía' : 'sin guía'}
        </ViewTitle>

        {replay && (
          <p className="notice">
            <strong>Repetición:</strong> esta compra no cambia su avance.
          </p>
        )}

        <p className="lead">{intro}</p>

        <p className="card task-card">
          <strong>Su tarea:</strong> {task.goal}
        </p>

        <ul>
          {task.guided ? (
            <li>El guía le dice qué hacer en cada paso y le muestra dónde tocar.</li>
          ) : (
            <li>
              Esta vez no hay guía. Si no sabe qué hacer, toque <strong>«Ayuda»</strong>, arriba de la pantalla.
            </li>
          )}
          <li>Pueden aparecer avisos por sorpresa. Usted decide qué hacer en cada uno.</li>
          <li>No hay límite de tiempo. Vaya a su ritmo.</li>
        </ul>

        <div className="btn-stack">
          <ListenButton id="intro" texts={[intro]} className="btn btn--secondary btn--wide" />
          <button type="button" className="btn btn--wide btn--big" onClick={onStart}>
            Empezar esta compra
          </button>
          <button type="button" className="btn btn--secondary btn--wide" onClick={onMenu}>
            <span aria-hidden="true">←</span>
            Volver al menú
          </button>
        </div>
      </main>
    </>
  );
}
