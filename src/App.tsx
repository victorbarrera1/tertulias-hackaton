import { useEffect, useState } from 'react';
import { CallMode } from './components/CallMode.tsx';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import { Consent } from './components/Consent.tsx';
import { Menu } from './components/Menu.tsx';
import { Progress } from './components/Progress.tsx';
import { Store, type StoreResult } from './components/Store.tsx';
import { TaskIntro } from './components/TaskIntro.tsx';
import { momentsOf, tasks } from './data/index.ts';
import { orderNumberFor } from './lib/practiceData.ts';
import { stopSpeaking } from './lib/speech.ts';
import { loadState, saveState } from './lib/storage.ts';
import { VoiceAutoContext } from './lib/useSpeech.ts';
import type { Screen, TaskRecord } from './types.ts';

/** Primera compra que la persona todavía no hace. -1 si ya hizo todas. */
function nextTaskIndex(records: TaskRecord[]): number {
  return tasks.findIndex((task) => !records.some((record) => record.taskId === task.id));
}

/**
 * Atajo para la demostración: «?compra=3» abre la compra 3 en modo repetición.
 * En ese modo no se guarda nada: el avance de la persona no cambia.
 */
function replayIndexFromUrl(): number | null {
  try {
    const value = new URLSearchParams(window.location.search).get('compra');
    const number = Number(value);
    return value !== null && Number.isInteger(number) && number >= 1 && number <= tasks.length ? number - 1 : null;
  } catch {
    return null;
  }
}

function clearReplayFromUrl(): void {
  try {
    window.history.replaceState(null, '', window.location.pathname);
  } catch {
    // Si el navegador no lo permite, la dirección queda como está.
  }
}

export default function App() {
  // Lo guardado en este aparato se lee una sola vez, al abrir la app.
  const [initial] = useState(loadState);
  const [initialReplay] = useState(() => (initial.consent ? replayIndexFromUrl() : null));

  const [consent, setConsent] = useState(initial.consent);
  const [voiceAuto, setVoiceAuto] = useState(initial.voiceAuto);
  const [records, setRecords] = useState<TaskRecord[]>(initial.records);
  const [screen, setScreen] = useState<Screen>(
    !initial.consent ? 'consent' : initialReplay !== null ? 'store' : 'menu',
  );
  const [taskIndex, setTaskIndex] = useState(initialReplay ?? 0);
  const [replaying, setReplaying] = useState(initialReplay !== null);
  const [shopping, setShopping] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [confirmRestart, setConfirmRestart] = useState(false);

  useEffect(() => {
    saveState({ consent, voiceAuto, records });
  }, [consent, voiceAuto, records]);

  // La tecla Escape detiene la voz desde cualquier parte de la app.
  useEffect(() => {
    const stopOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stopSpeaking();
    };
    window.addEventListener('keydown', stopOnEscape, true);
    return () => window.removeEventListener('keydown', stopOnEscape, true);
  }, []);

  const task = tasks[taskIndex];
  const doneCount = tasks.filter((item) => records.some((record) => record.taskId === item.id)).length;

  const go = (next: Screen) => {
    stopSpeaking();
    setScreen(next);
  };

  const leaveReplay = () => {
    setReplaying(false);
    clearReplayFromUrl();
    go('menu');
  };

  const openTask = (index: number) => {
    stopSpeaking();
    setReplaying(false);
    setTaskIndex(index);
    setShopping(false);
    setAttempt((value) => value + 1);
    setScreen('store');
  };

  const start = () => {
    const next = nextTaskIndex(records);
    if (next === -1) setConfirmRestart(true);
    else openTask(next);
  };

  const saveRecord = (result: StoreResult): TaskRecord[] => {
    const record: TaskRecord = { taskId: task.id, phase: task.phase, ...result };
    const updated = [...records.filter((item) => item.taskId !== task.id), record];
    setRecords(updated);
    return updated;
  };

  const handleFinish = (result: StoreResult) => {
    if (replaying) {
      leaveReplay();
      return;
    }
    const next = nextTaskIndex(saveRecord(result));
    if (next === -1) go('results');
    else openTask(next);
  };

  const handleExit = (result: StoreResult) => {
    if (replaying) {
      leaveReplay();
      return;
    }
    // Una compra sin guía que se deja a medias queda registrada como no terminada.
    // Una práctica con guía que se deja a medias se puede hacer de nuevo.
    if (!task.guided) saveRecord(result);
    go('menu');
  };

  const isLastTask = taskIndex === tasks.length - 1;

  let continueLabel = isLastTask ? 'Ver mi avance' : 'Continuar con la compra que sigue';
  let exitNote = task.guided
    ? 'Si sale ahora, tendrá que empezar esta compra de nuevo.'
    : 'Si sale ahora, esta compra queda como no terminada y después seguirá con la que viene.';
  if (replaying) {
    continueLabel = 'Volver al menú';
    exitNote = 'Esta compra es una repetición. Si sale, su avance no cambia.';
  }

  return (
    <VoiceAutoContext.Provider value={voiceAuto}>
      {screen === 'consent' && (
        <Consent
          voiceAuto={voiceAuto}
          onVoiceAuto={setVoiceAuto}
          onAccept={() => {
            setConsent(true);
            go('menu');
          }}
        />
      )}

      {screen === 'menu' && (
        <Menu
          doneCount={doneCount}
          totalCount={tasks.length}
          voiceAuto={voiceAuto}
          onVoiceAuto={setVoiceAuto}
          onStart={start}
          onProgress={() => go('results')}
          onCall={() => go('call')}
        />
      )}

      {screen === 'store' && task && !shopping && (
        <TaskIntro
          key={`intro-${task.id}-${attempt}`}
          task={task}
          number={taskIndex + 1}
          total={tasks.length}
          replay={replaying}
          onStart={() => {
            stopSpeaking();
            setShopping(true);
          }}
          onMenu={replaying ? leaveReplay : () => go('menu')}
        />
      )}

      {screen === 'store' && task && shopping && (
        <Store
          key={`store-${task.id}-${attempt}`}
          goal={task.goal}
          targetProductId={task.targetProductId}
          orderNumber={orderNumberFor(task.id)}
          guided={task.guided}
          moments={momentsOf(task)}
          explain={task.phase === 'practice'}
          continueLabel={continueLabel}
          exitNote={exitNote}
          onFinish={handleFinish}
          onExit={handleExit}
        />
      )}

      {screen === 'results' && (
        <Progress
          records={records}
          onMenu={() => go('menu')}
          onReset={() => {
            setRecords([]);
            go('menu');
          }}
        />
      )}

      {screen === 'call' && <CallMode onMenu={() => go('menu')} />}

      {confirmRestart && (
        <ConfirmDialog
          title="¿Quiere practicar de nuevo?"
          stayLabel="No, volver al menú"
          goLabel="Sí, empezar de nuevo"
          onStay={() => setConfirmRestart(false)}
          onGo={() => {
            setConfirmRestart(false);
            setRecords([]);
            openTask(0);
          }}
        >
          <p>Para empezar de nuevo se borra su avance anterior, que está guardado solo en este aparato.</p>
        </ConfirmDialog>
      )}
    </VoiceAutoContext.Provider>
  );
}
