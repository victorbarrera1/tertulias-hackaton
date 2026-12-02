import { useState } from 'react';
import { uiTexts, type FeedbackKey } from '../data/index.ts';
import { ANSWER_LABELS, CHANNEL_INFO, SIGNAL_LABELS } from '../lib/labels.ts';
import { REAL_DOMAIN } from '../lib/practiceData.ts';
import { isGoodAnswer } from '../lib/score.ts';
import { markSignals, toParagraphs, type Segment } from '../lib/signals.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import type { Answer, Moment } from '../types.ts';
import { AddressBar } from './AddressBar.tsx';
import { Dialog } from './Dialog.tsx';
import { ListenButton } from './ListenButton.tsx';
import { TrustButton } from './TrustButton.tsx';

/** Las 3 respuestas se ven iguales: ninguna sugiere cuál es la correcta. */
const ANSWERS: { id: Answer; icon: string; hint: string }[] = [
  { id: 'continue', icon: '➜', hint: 'Confío en este aviso' },
  { id: 'suspicious', icon: '✋', hint: 'No hago lo que dice' },
  { id: 'unsure', icon: '?', hint: 'Prefiero verificar primero' },
];

/** Texto con las señales subrayadas y numeradas. El color no es la única señal. */
function Marked({ segments }: { segments: Segment[] }) {
  return (
    <>
      {segments.map((segment, index) =>
        segment.signal === null ? (
          <span key={index}>{segment.text}</span>
        ) : (
          <mark key={index} className="signal">
            {segment.text}
            <span className="signal__num">
              <span className="sr-only"> (señal </span>
              {segment.signal + 1}
              <span className="sr-only">)</span>
            </span>
          </mark>
        ),
      )}
    </>
  );
}

/** El aviso, con un aspecto distinto según el canal por donde llega. */
function MomentFrame({ moment, marked }: { moment: Moment; marked: boolean }) {
  const quotes = marked ? moment.signals.map((signal) => signal.quote) : [];
  const paragraphs = toParagraphs(markSignals(moment.body, quotes));
  const domain = moment.fakeDomain ?? REAL_DOMAIN;
  const domainNode = <Marked segments={markSignals(domain, quotes)} />;
  const { channel, sender, title } = moment;
  const isMessage = channel === 'whatsapp' || channel === 'chat';

  const body = paragraphs.map((paragraph, index) => (
    <p key={index} className={isMessage ? 'bubble' : undefined}>
      <Marked segments={paragraph} />
    </p>
  ));

  return (
    <>
      {channel === 'page' && <AddressBar domain={domain} marked={domainNode} announce={false} />}
      <div className={`moment__frame moment__frame--${channel}`}>
        {channel === 'popup' && sender && <p className="moment__tag">{sender}</p>}
        {(channel === 'email' || isMessage) && sender && (
          <p className="moment__meta">
            <strong>De:</strong> {sender}
          </p>
        )}
        <h2 id="momento-titulo" className="moment__title">
          {channel === 'email' && <span className="moment__subject">Asunto: </span>}
          {title}
        </h2>
        {body}
        {channel === 'popup' && (
          <p className="moment__link">
            Dirección de la oferta: <strong className="moment__domain">{domainNode}</strong>
          </p>
        )}
      </div>
    </>
  );
}

function SourceLine({ moment }: { moment: Moment }) {
  const { name, url } = moment.source;
  const hasLink = /^https?:\/\//.test(url);
  return (
    <p className="soft moment__source">
      Basado en una alerta de:{' '}
      {hasLink ? (
        <a href={url} target="_blank" rel="noopener noreferrer">
          {name}
          <span className="sr-only"> (se abre en otra pestaña)</span>
        </a>
      ) : (
        'fuente pendiente'
      )}
      .{!moment.verified && hasLink ? ' Una persona del equipo aún debe revisar esta fuente.' : ''}
    </p>
  );
}

interface MomentDialogProps {
  moment: Moment;
  /** En la práctica se explica cada respuesta. En las pruebas no. */
  explain: boolean;
  /** La persona respondió. Se registra de inmediato. */
  onAnswer: (answer: Answer) => void;
  /** Cierra el diálogo: después de responder (pruebas) o de leer la explicación (práctica). */
  onClose: () => void;
}

/**
 * Un «momento»: una oferta, un correo, un WhatsApp, un chat o una página que
 * aparece por sorpresa. La persona elige entre 3 respuestas. No tiene límite
 * de tiempo y no se cierra solo.
 */
export function MomentDialog({ moment, explain, onAnswer, onClose }: MomentDialogProps) {
  const [answer, setAnswer] = useState<Answer | null>(null);
  const showFeedback = explain && answer !== null;

  const feedbackKey: FeedbackKey = `${moment.verdict}_${answer ?? 'unsure'}`;
  const headline = uiTexts.feedback[feedbackKey];
  const good = answer !== null && isGoodAnswer(moment.verdict, answer);
  const spoken = [headline, moment.summary, moment.whatToDo];

  useAutoSpeak(spoken, 'feedback', showFeedback);

  const choose = (choice: Answer) => {
    onAnswer(choice);
    if (explain) setAnswer(choice);
    else onClose();
  };

  const channel = CHANNEL_INFO[moment.channel];

  return (
    <Dialog
      labelledBy="momento-titulo"
      className={`moment moment--${moment.channel}`}
      resetKey={showFeedback ? 'feedback' : 'question'}
    >
      {/*
        Al responder, el foco pasa al resultado (✓ o ✗ con palabras): así se lee siempre.
        La línea que sigue es una región aria-live="polite": avisa, sin interrumpir,
        que las señales quedaron marcadas.
      */}
      {showFeedback && (
        <div className={good ? 'verdict verdict--ok' : 'verdict verdict--miss'}>
          <span className="verdict__icon" aria-hidden="true">
            {good ? '✓' : '✗'}
          </span>
          <p className="verdict__text" tabIndex={-1} data-autofocus>
            {headline}
          </p>
        </div>
      )}

      {/* Al abrir, el foco llega aquí: la lectura empieza arriba y no se salta el remitente. */}
      <p
        className="moment__intro"
        aria-live="polite"
        tabIndex={-1}
        data-autofocus={showFeedback ? undefined : true}
      >
        <span aria-hidden="true">{channel.icon} </span>
        {showFeedback
          ? 'Mire las señales marcadas con un número.'
          : `${channel.arrived}. Lea con calma y responda más abajo.`}
      </p>

      <MomentFrame moment={moment} marked={showFeedback} />

      {!showFeedback && (
        <div className="moment__ask" role="group" aria-labelledby="momento-pregunta">
          <p id="momento-pregunta" className="moment__question">
            ¿Qué hace usted?
          </p>
          {!explain && (
            <p className="soft moment__note">
              En esta compra no hay explicación. Su respuesta se guarda y al final verá qué era cada aviso.
            </p>
          )}
          <div className="btn-stack">
            {ANSWERS.map((option) => (
              <button
                key={option.id}
                type="button"
                className="btn btn--secondary btn--wide answer"
                onClick={() => choose(option.id)}
              >
                <span className="answer__icon" aria-hidden="true">
                  {option.icon}
                </span>
                <span className="answer__text">
                  <span className="answer__label">{ANSWER_LABELS[option.id]}</span>
                  <span className="answer__hint">{option.hint}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {showFeedback && answer !== null && (
        <div className="moment__explain">
          <p>
            Usted respondió: <strong>«{ANSWER_LABELS[answer]}»</strong>.
          </p>
          <h3>{moment.verdict === 'scam' ? 'Señales de trampa' : 'Señales de confianza'}</h3>
          {/* role="list": con list-style none, algunos lectores de pantalla dejan de anunciar la lista. */}
          <ol className="signals" role="list">
            {moment.signals.map((signal, index) => (
              <li key={index}>
                <span className="signals__num">
                  <span className="sr-only">Señal </span>
                  {index + 1}
                </span>
                <span>
                  <strong>{SIGNAL_LABELS[signal.kind]}:</strong> «{signal.quote}». {signal.explanation}
                </span>
              </li>
            ))}
          </ol>
          <p>
            <strong>En resumen:</strong> {moment.summary}
          </p>
          <p>
            <strong>Qué hacer:</strong> {moment.whatToDo}
          </p>
          <div className="btn-stack">
            <ListenButton
              id="feedback"
              texts={spoken}
              label="Escuchar la explicación"
              className="btn btn--secondary btn--wide"
            />
            <TrustButton moment={moment} />
            <button type="button" className="btn btn--wide" onClick={onClose}>
              Continuar
            </button>
          </div>
          <SourceLine moment={moment} />
        </div>
      )}
    </Dialog>
  );
}
