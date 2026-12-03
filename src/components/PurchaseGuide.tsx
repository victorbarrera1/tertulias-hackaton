import { formatPrice } from '../lib/format.ts';
import {
  DECLARED_ADVICE,
  GLOSSARY,
  GUIDE_REVIEWED,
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
 * Esta página no ve la pantalla de la tienda. Por eso da un paso a la vez y la persona cuenta dónde va.
 */
export function PurchaseGuide({ guide, onStep, onLeave, onDeclare, onPractice, onCompare, onFinish }: PurchaseGuideProps) {
  const { step } = guide;
  const storeLink = (label: string) => (
    <a className="btn btn--wide btn--big" href={guide.url} target="_blank" rel="noopener noreferrer" onClick={onLeave}>
      {label}: {guide.domain}
      <span className="sr-only"> (se abre en una pestaña nueva)</span>
    </a>
  );

  let body = null;

  if (step === 'antes' || step === 'carro' || step === 'despacho' || step === 'pago') {
    const text = STEP_TEXT[step];
    const spoken = [text.instruction, ...(text.detail ? [text.detail] : [])];
    body = (
      <>
        <section className="card where" aria-labelledby="paso-titulo">
          <h2 id="paso-titulo" tabIndex={-1} data-step-title>
            {text.title}
          </h2>
          <p className="lead">{text.instruction}</p>
          {text.detail && <p>{text.detail}</p>}
          {step === 'pago' && (
            <p className="mic-state mic-state--off">
              <span aria-hidden="true">🔇</span>
              El micrófono está apagado mientras usted paga.
            </p>
          )}
          <ListenButton id={`guia-${step}`} texts={spoken} label="Escuchar este paso" className="btn btn--secondary btn--wide" />
        </section>

        <div className="btn-stack">
          {step === 'antes' ? (
            <>
              {storeLink('Abrir la tienda')}
              <button type="button" className="btn btn--secondary btn--wide" onClick={onPractice}>
                Practicar primero en la tienda de prueba
              </button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn--wide btn--big" onClick={() => onStep(nextStep(step))}>
                {step === 'pago' ? 'Ya pasé por el pago' : 'Listo, ¿qué sigue?'}
              </button>
              <button type="button" className="btn btn--secondary btn--wide" onClick={() => onStep('volver')}>
                Estoy en otra parte
              </button>
              {step === 'pago' && (
                <button type="button" className="btn btn--secondary btn--wide" onClick={onCompare}>
                  El total es mucho: volver a comparar
                </button>
              )}
            </>
          )}
        </div>
      </>
    );
  } else if (step === 'volver') {
    body = (
      <section aria-labelledby="paso-titulo" className="stack">
        <h2 id="paso-titulo" tabIndex={-1} data-step-title>
          ¿En qué parte quedó?
        </h2>
        <p>Cuéntenos dónde va en la tienda. Le damos un paso a la vez.</p>
        <div className="btn-stack">
          <button type="button" className="btn btn--wide" onClick={() => onStep('carro')}>
            En el carro
          </button>
          <button type="button" className="btn btn--wide" onClick={() => onStep('despacho')}>
            En el despacho
          </button>
          <button type="button" className="btn btn--wide" onClick={() => onStep('pago')}>
            En el pago
          </button>
          <button type="button" className="btn btn--secondary btn--wide" onClick={() => onStep('despues')}>
            Ya pasé por el pago
          </button>
          <button type="button" className="btn btn--secondary btn--wide" onClick={() => onStep('antes')}>
            Todavía no abro la tienda
          </button>
          <button type="button" className="btn btn--secondary btn--wide" onClick={() => onDeclare('dejo-la-compra')}>
            Dejé la compra
          </button>
        </div>
      </section>
    );
  } else if (step === 'despues') {
    body = (
      <section aria-labelledby="paso-titulo" className="stack">
        <h2 id="paso-titulo" tabIndex={-1} data-step-title>
          ¿Cómo le fue con el pago?
        </h2>
        <div className="btn-stack">
          <button type="button" className="btn btn--wide btn--big" onClick={() => onDeclare('vio-confirmacion')}>
            Vi la confirmación
          </button>
          <button type="button" className="btn btn--secondary btn--wide btn--big" onClick={() => onDeclare('pendiente')}>
            Quedó pendiente
          </button>
          <button type="button" className="btn btn--secondary btn--wide btn--big" onClick={() => onDeclare('necesita-ayuda')}>
            Necesito ayuda
          </button>
        </div>
      </section>
    );
  } else {
    const advice = guide.declared ? DECLARED_ADVICE[guide.declared] : '';
    body = (
      <section aria-labelledby="paso-titulo" className="stack">
        <h2 id="paso-titulo" tabIndex={-1} data-step-title>
          {guide.declared === 'vio-confirmacion' ? 'Usted nos informó que la compra quedó hecha' : 'Qué hacer ahora'}
        </h2>
        <p className="notice">{advice}</p>
        <p className="soft">
          Esta página no ve la tienda: anotamos lo que usted nos cuenta. La confirmación real es la que le da la
          tienda.
        </p>
        <div className="btn-stack">
          {guide.declared !== 'vio-confirmacion' && guide.declared !== 'dejo-la-compra' && (
            <button type="button" className="btn btn--secondary btn--wide" onClick={() => onStep('volver')}>
              Seguir con la guía
            </button>
          )}
          <button type="button" className="btn btn--wide" onClick={onFinish}>
            Terminar y buscar otro producto
          </button>
        </div>
      </section>
    );
  }

  return (
    <>
      <ViewTitle docTitle="Guía para comprar">Guía para comprar</ViewTitle>
      <p>
        <strong>{guide.title}</strong>, en {guide.store}. Precio revisado: {formatPrice(guide.price)}, más el despacho.
      </p>

      {body}

      {step !== 'antes' && step !== 'fin' && (
        <a className="btn btn--secondary btn--wide" href={guide.url} target="_blank" rel="noopener noreferrer" onClick={onLeave}>
          Volver a la tienda: {guide.domain}
          <span className="sr-only"> (se abre en una pestaña nueva)</span>
        </a>
      )}

      <section aria-labelledby="dudas-titulo" className="section">
        <h2 id="dudas-titulo">Dudas frecuentes</h2>
        {GLOSSARY.map((item) => (
          <details key={item.question} className="assistant__more">
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </section>

      <p className="soft">
        Usted paga en la tienda, con un medio que ya tenga. Esta página no cobra, no guarda tarjetas y no ve la
        pantalla de la tienda. Guía general, revisada el {GUIDE_REVIEWED}: no es la guía de una tienda en particular.
      </p>
      <button type="button" className="btn btn--secondary btn--wide" onClick={onFinish} data-focus-fallback>
        Cerrar la guía
      </button>
    </>
  );
}
