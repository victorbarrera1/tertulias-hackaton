import { useEffect, useState } from 'react';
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

export default function App() {
  // Lo guardado en este aparato se lee una sola vez, al abrir la app.
  const [initial] = useState(loadState);
  const [consent, setConsent] = useState(initial.consent);
  const [voiceAuto, setVoiceAuto] = useState(initial.voiceAuto);
  const [records, setRecords] = useState<TaskRecord[]>(initial.records);
  const [screen, setScreen] = useState<Screen>(initial.consent ? 'menu' : 'consent');
  const [taskIndex, setTaskIndex] = useState(0);
  const [shopping, setShopping] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [confirmRestart, setConfirmRestart] = useState(false);

  useEffect(() => {
    saveState({ consent, voiceAuto, records });
  }, [consent, voiceAuto, records]);

  const task = tasks[taskIndex];
  const doneCount = tasks.filter((item) => records.some((record) => record.taskId === item.id)).length;

  const go = (next: Screen) => {
    stopSpeaking();
    setScreen(next);
  };

  const openTask = (index: number) => {
    stopSpeaking();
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
    const next = nextTaskIndex(saveRecord(result));
    if (next === -1) go('results');
    else openTask(next);
  };

  const handleExit = (result: StoreResult) => {
    // Una compra sin guía que se deja a medias queda registrada como no terminada.
    // Una práctica con guía que se deja a medias se puede hacer de nuevo.
    if (!task.guided) saveRecord(result);
    go('menu');
  };

  const isLastTask = taskIndex === tasks.length - 1;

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
        />
      )}

      {screen === 'store' && task && !shopping && (
        <TaskIntro
          key={`intro-${task.id}-${attempt}`}
          task={task}
          number={taskIndex + 1}
          total={tasks.length}
          onStart={() => {
            stopSpeaking();
            setShopping(true);
          }}
          onMenu={() => go('menu')}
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
          continueLabel={isLastTask ? 'Ver mi avance' : 'Continuar con la compra que sigue'}
          exitNote={
            task.guided
              ? 'Si sale ahora, tendrá que empezar esta compra de nuevo.'
              : 'Si sale ahora, esta compra queda como no terminada y después seguirá con la que viene.'
          }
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
