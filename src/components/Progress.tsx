import { useState } from 'react';
import { findMoment, uiTexts } from '../data/index.ts';
import { ANSWER_LABELS } from '../lib/labels.ts';
import { beforeAfter, describeScams, falseAlarmsCell, scamsCell } from '../lib/progressText.ts';
import { isGoodAnswer, scorePhase } from '../lib/score.ts';
import type { PhaseScore, TaskRecord } from '../types.ts';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { ListenButton } from './ListenButton.tsx';
import { PracticeStrip } from './PracticeStrip.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface ProgressProps {
  records: TaskRecord[];
  onMenu: () => void;
  /** Borra el avance guardado en este aparato. */
  onReset: () => void;
}

function CompareTable({ pre, post }: { pre: PhaseScore; post: PhaseScore }) {
  const rows: { label: string; before: string; after: string }[] = [
    { label: '¿Terminó la compra?', before: pre.completed ? 'Sí' : 'No', after: post.completed ? 'Sí' : 'No' },
    { label: 'Veces que pidió ayuda', before: String(pre.helpUsed), after: String(post.helpUsed) },
    { label: 'Pasos que dio', before: String(pre.steps), after: String(post.steps) },
    { label: 'Trampas que detectó', before: scamsCell(pre), after: scamsCell(post) },
    { label: 'Avisos reales que tomó por trampa', before: falseAlarmsCell(pre), after: falseAlarmsCell(post) },
  ];

  return (
    <table className="compare">
      <caption>Antes y después, en números</caption>
      <thead>
        <tr>
          <th scope="col">Qué se midió</th>
          <th scope="col">Antes</th>
          <th scope="col">Ahora</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            <td>{row.before}</td>
            <td>{row.after}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Repaso de los avisos de las dos compras sin guía, que no tuvieron explicación en el momento. */
function Review({ records }: { records: TaskRecord[] }) {
  const tests = records.filter((record) => record.phase !== 'practice');
  const items = tests.flatMap((record) =>
    record.answers.map((entry) => ({ entry, moment: findMoment(entry.momentId), phase: record.phase })),
  );
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="repaso-titulo" className="section">
      <h2 id="repaso-titulo">Repaso de los avisos sin guía</h2>
      <p>En las compras sin guía no hubo explicación. Aquí está lo que era cada aviso.</p>
      <ul className="review" role="list">
        {items.map(({ entry, moment, phase }) => {
          if (!moment) return null;
          const good = isGoodAnswer(entry.verdict, entry.answer);
          return (
            <li key={`${phase}-${entry.momentId}`} className="card">
              <p className="soft review__when">{phase === 'pre' ? 'Primera compra' : 'Última compra'}</p>
              <p className="review__title">
                <strong>{moment.title}</strong>
              </p>
              <div className={good ? 'verdict verdict--ok' : 'verdict verdict--miss'}>
                <span className="verdict__icon" aria-hidden="true">
                  {good ? '✓' : '✗'}
                </span>
                {/* ✓ o ✗ siempre con una palabra: «Bien» o «Esta vez no». */}
                <p className="verdict__text">
                  {good ? 'Bien. ' : 'Esta vez no. '}
                  {entry.verdict === 'scam' ? 'Era una trampa.' : 'Era un aviso real.'} Usted respondió «
                  {ANSWER_LABELS[entry.answer]}».
                </p>
              </div>
              <p>{moment.summary}</p>
              <p>
                <strong>Qué hacer:</strong> {moment.whatToDo}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** «Mi avance»: el antes y el después en palabras simples. */
export function Progress({ records, onMenu, onReset }: ProgressProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const pre = scorePhase(records, 'pre');
  const practice = scorePhase(records, 'practice');
  const post = scorePhase(records, 'post');
  const { before, after } = beforeAfter(pre, post);

  const intro = !pre ? uiTexts.progress.empty : !post ? uiTexts.progress.partial : uiTexts.progress.done;
  const practiceScams = practice ? describeScams(practice) : null;
  const practiceLine = practiceScams ? `En la práctica con guía: ${practiceScams}.` : null;
  const spoken = [intro, before, after, practiceLine].filter((text): text is string => text !== null);

  return (
    <>
      <PracticeStrip />
      <main className="page stack">
        <ViewTitle docTitle="Mi avance">Mi avance</ViewTitle>
        <p className="lead">{intro}</p>

        {(before || after) && (
          <div className="before-after">
            {before && (
              <div className="card before-after__card">
                <h2>Antes de practicar</h2>
                <p>{before}</p>
              </div>
            )}
            {after && (
              <div className="card before-after__card before-after__card--after">
                <h2>Después de practicar</h2>
                <p>{after}</p>
              </div>
            )}
          </div>
        )}

        {practiceLine && <p>{practiceLine}</p>}

        {pre && post && <CompareTable pre={pre} post={post} />}

        <Review records={records} />

        <div className="btn-stack section">
          <ListenButton
            id="progress"
            texts={spoken}
            label="Escuchar mi avance"
            className="btn btn--secondary btn--wide"
          />
          <button type="button" className="btn btn--wide" onClick={onMenu}>
            <span aria-hidden="true">←</span>
            Volver al menú
          </button>
          {records.length > 0 && (
            <button type="button" className="btn btn--secondary btn--wide" onClick={() => setConfirmReset(true)}>
              Borrar mi avance
            </button>
          )}
        </div>
      </main>

      {confirmReset && (
        <ConfirmDialog
          title="¿Quiere borrar su avance?"
          stayLabel="No, dejarlo como está"
          goLabel="Sí, borrar mi avance"
          onStay={() => setConfirmReset(false)}
          onGo={() => {
            setConfirmReset(false);
            onReset();
          }}
        >
          <p>Se borra lo que está guardado en este aparato. No se puede recuperar.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
