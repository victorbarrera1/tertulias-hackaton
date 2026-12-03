import { useState } from 'react';
import {
  DECLARED_ADVICE,
  GLOSSARY,
  nextStep,
  STEP_TEXT,
  type Declared,
  type GuideState,
  type GuideStep,
} from '../lib/guide.ts';
import { ListenButton } from './ListenButton.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface PurchaseGuideProps {
  guide: GuideState;
  onStep: (step: GuideStep) => void;
  /** La persona abrió la tienda desde la guía. */
  onLeave: () => void;
  /** Lo que la persona informa al volver. */
  onDeclare: (declared: Declared) => void;
  onPractice: () => void;
  /** Volver a comparar precios. */
  onCompare: () => void;
  /** Cerrar la guía. */
  onFinish: () => void;
}

/**
 * Guía para comprar: la compra continúa después del enlace.
 * Un paso por pantalla, sin deslizar. Esta página no ve la tienda: la persona cuenta dónde va.
 */
export function PurchaseGuide({ guide, onStep, onLeave, onDeclare, onPractice, onCompare, onFinish }: PurchaseGuideProps) {
  const { step } = guide;
  /** null: la guía. 'lista': las dudas. Un número: la respuesta a una duda. */
  const [doubt, setDoubt] = useState<null | 'lista' | number>(null);

  if (doubt === 'lista') {
    return (
      <>
        <div className="screen-body">
          <ViewTitle key="dudas" docTitle="Dudas" className="q">
            ¿Qué duda tiene?
          </ViewTitle>
          <div className="screen-actions">
            {GLOSSARY.map((item, index) => (
              <button key={item.question} type="button" className="pick" onClick={() => setDoubt(index)}>
                {item.question}
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="link-quiet" onClick={() => setDoubt(null)}>
          Volver a la guía
        </button>
      </>
    );
  }

  if (typeof doubt === 'number') {
    const item = GLOSSARY[doubt];
    return (
      <>
        <div className="screen-body">
          <ViewTitle key={`duda-${doubt}`} docTitle={`Duda ${doubt + 1}`} className="q">
            {item.question}
          </ViewTitle>
          <p className="lead">{item.answer}</p>
          <ListenButton id="duda" texts={[item.answer]} label="Escuchar" className="link-quiet" />
        </div>
        <div className="screen-actions">
          <button type="button" className="yes" onClick={() => setDoubt(null)}>
            Entendí
          </button>
          <button type="button" className="link-quiet" onClick={() => setDoubt('lista')}>
            Tengo otra duda
          </button>
        </div>
      </>
    );
  }

  const storeLink = (label: string, className: string) => (
    <a className={className} href={guide.url} target="_blank" rel="noopener noreferrer" onClick={onLeave}>
      {label} {guide.domain}
      <span className="sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  );
  const doubtLink = (
    <button type="button" className="link-quiet" onClick={() => setDoubt('lista')}>
      Dudas
    </button>
  );

  if (step === 'antes' || step === 'carro' || step === 'despacho' || step === 'pago') {
    const text = STEP_TEXT[step];
    const spoken = [text.instruction, ...(text.detail ? [text.detail] : [])];
    return (
      <>
        <div className="screen-body">
          <ViewTitle docTitle="Guía para comprar" className="q">
            {step === 'antes' ? `Vamos a ${guide.store}` : text.title}
          </ViewTitle>
          <p className="lead" data-step-title>
            {text.instruction}{' '}
            <ListenButton id={`guia-${step}`} texts={spoken} label="Escuchar" stopLabel="Detener" className="link-inline" />
          </p>
          {step === 'antes' && <p className="elder-hint optional">Modelo: {guide.title}</p>}
          {text.detail && <p className={step === 'antes' ? 'elder-hint' : 'elder-hint optional'}>{text.detail}</p>}
          {step === 'pago' && (
            <p className="elder-hint">
              <strong>Micrófono apagado.</strong> Si el total es mucho, puede{' '}
              <button type="button" className="link-inline" onClick={onCompare}>
                comparar de nuevo
              </button>
              .
            </p>
          )}
        </div>

        <div className="screen-actions">
          {step === 'antes' ? (
            <>
              {storeLink('Abrir', 'yes')}
              <button type="button" className="no" onClick={onPractice}>
                Practicar primero
              </button>
            </>
          ) : (
            <>
              <button type="button" className="yes" onClick={() => onStep(nextStep(step))}>
                {step === 'pago' ? 'Ya pasé por el pago' : 'Listo, ¿qué sigue?'}
              </button>
              {step !== 'pago' && storeLink('Volver a', 'no')}
            </>
          )}
          <div className="quiet-row">
            {doubtLink}
            {step !== 'antes' && (
              <button type="button" className="link-quiet" onClick={() => onStep('volver')}>
                Otro paso
              </button>
            )}
          </div>
        </div>
      </>
    );
  }

  if (step === 'volver') {
    return (
      <>
        <div className="screen-body">
          <ViewTitle docTitle="Guía para comprar" className="q">
            ¿En qué parte quedó?
          </ViewTitle>
          <div className="screen-actions">
            <button type="button" className="pick" onClick={() => onStep('carro')}>
              En el carro
            </button>
            <button type="button" className="pick" onClick={() => onStep('despacho')}>
              En el despacho
            </button>
            <button type="button" className="pick" onClick={() => onStep('pago')}>
              En el pago
            </button>
            <button type="button" className="pick" onClick={() => onStep('despues')}>
              Ya pasé por el pago
            </button>
          </div>
        </div>
        <div className="quiet-row">
          <button type="button" className="link-quiet" onClick={() => onStep('antes')}>
            Todavía no abro la tienda
          </button>
          <button type="button" className="link-quiet" onClick={() => onDeclare('dejo-la-compra')}>
            Dejé la compra
          </button>
        </div>
      </>
    );
  }

  if (step === 'despues') {
    return (
      <>
        <div className="screen-body">
          <ViewTitle docTitle="Guía para comprar" className="q">
            ¿Cómo le fue con el pago?
          </ViewTitle>
        </div>
        <div className="screen-actions">
          <button type="button" className="yes" onClick={() => onDeclare('vio-confirmacion')}>
            Vi la confirmación
          </button>
          <button type="button" className="no" onClick={() => onDeclare('pendiente')}>
            Quedó pendiente
          </button>
          <button type="button" className="no" onClick={() => onDeclare('necesita-ayuda')}>
            Necesito ayuda
          </button>
        </div>
      </>
    );
  }

  const advice = guide.declared ? DECLARED_ADVICE[guide.declared] : '';
  return (
    <>
      <div className="screen-body">
        <ViewTitle docTitle="Guía para comprar" className="q">
          {guide.declared === 'vio-confirmacion' ? 'Listo' : 'Qué hacer ahora'}
        </ViewTitle>
        <p className="lead">{advice}</p>
        <p className="elder-hint optional">Anotamos lo que usted nos cuenta. La confirmación real es la que le da la tienda.</p>
      </div>
      <div className="screen-actions">
        <button type="button" className="yes" onClick={onFinish}>
          Buscar otro producto
        </button>
        {guide.declared !== 'vio-confirmacion' && guide.declared !== 'dejo-la-compra' && (
          <button type="button" className="no" onClick={() => onStep('volver')}>
            Seguir con la guía
          </button>
        )}
      </div>
    </>
  );
}
