import { useEffect, useRef, useState } from 'react';
import { formatPrice } from '../lib/format.ts';
import { STEP_TEXT } from '../lib/guide.ts';
import { ViewTitle } from './ViewTitle.tsx';

// Tienda de prueba del equipo. NO es una tienda real y no se cobra dinero.
// Sirve para ensayar una compra de punta a punta, con ayuda en cada paso. Como esta tienda es
// de esta misma página, aquí sí se sabe cómo terminó el pago de prueba.
// Que funcione aquí no significa que exista una integración con una tienda real.

export type TestStoreStep = 'producto' | 'carro' | 'despacho' | 'pago' | 'resultado';
export type TestOutcome = 'aprobado' | 'rechazado' | 'pendiente';

const HOME_DELIVERY = 3990;
/** Número de pedido de prueba. Siempre el mismo: no es un pedido real. */
const TEST_ORDER = 'PRUEBA-0001';

interface TestStoreProps {
  /** Nombre del artículo de prueba. */
  item: string;
  price: number;
  /** Presupuesto que dijo la persona, si dijo uno. */
  budget: number | null;
  /** Para que la asistente sepa qué hay en pantalla. */
  onStepChange: (step: TestStoreStep) => void;
  /** Resultado del pago de prueba. */
  onResult: (outcome: TestOutcome) => void;
  /** La persona dejó la compra antes de autorizar. */
  onCancel: () => void;
  onFinish: () => void;
}

const HELP: Record<Exclude<TestStoreStep, 'resultado'>, string> = {
  producto: STEP_TEXT.antes.instruction,
  carro: STEP_TEXT.carro.instruction,
  despacho: STEP_TEXT.despacho.instruction,
  pago: 'Revise el total. Si está de acuerdo, confirme usted. En una tienda real, aquí escribiría los datos de su tarjeta. En esta prueba no se escribe ningún dato.',
};

export function TestStore({ item, price, budget, onStepChange, onResult, onCancel, onFinish }: TestStoreProps) {
  const [step, setStep] = useState<TestStoreStep>('producto');
  const [delivery, setDelivery] = useState<'retiro' | 'domicilio'>('domicilio');
  const [outcome, setOutcome] = useState<TestOutcome | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const shipping = delivery === 'domicilio' ? HOME_DELIVERY : 0;
  const total = price + shipping;
  const overBudget = budget !== null && total > budget;

  const go = (next: TestStoreStep) => {
    setStep(next);
    onStepChange(next);
  };

  // Al cambiar de paso, el foco va al título del paso.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    titleRef.current?.focus();
  }, [step, outcome]);

  const pay = (result: TestOutcome) => {
    setOutcome(result);
    onResult(result);
    go('resultado');
  };

  const summary = (
    <dl className="summary">
      <div className="summary__row">
        <dt>{item}</dt>
        <dd>
          <strong>{formatPrice(price)}</strong>
        </dd>
      </div>
      {(step === 'despacho' || step === 'pago' || step === 'resultado') && (
        <>
          <div className="summary__row">
            <dt>{delivery === 'domicilio' ? 'Despacho a domicilio' : 'Retiro en tienda'}</dt>
            <dd>{shipping === 0 ? 'Gratis' : formatPrice(shipping)}</dd>
          </div>
          <div className="summary__row summary__row--total">
            <dt>Total</dt>
            <dd>
              <strong>{formatPrice(total)}</strong>
            </dd>
          </div>
        </>
      )}
    </dl>
  );

  return (
    <>
      <p className="notice" role="note">
        <strong>Tienda de prueba del equipo.</strong> No es una tienda real. No se cobra dinero y no se pide ningún dato.
      </p>
      <ViewTitle docTitle="Tienda de prueba">Tienda de prueba</ViewTitle>

      {step !== 'resultado' && (
        <p className="card why">
          <strong>Ayuda para este paso:</strong> {HELP[step]}
        </p>
      )}

      {step === 'producto' && (
        <section className="card stack" aria-labelledby="tp-titulo">
          <h2 id="tp-titulo" ref={titleRef} tabIndex={-1}>
            {item}
          </h2>
          <p className="price">{formatPrice(price)}</p>
          <p className="soft">Artículo de prueba, con el precio de la opción que usted eligió.</p>
          <button type="button" className="btn btn--wide btn--big" onClick={() => go('carro')}>
            Agregar al carro
          </button>
        </section>
      )}

      {step === 'carro' && (
        <section className="card stack" aria-labelledby="tp-titulo">
          <h2 id="tp-titulo" ref={titleRef} tabIndex={-1}>
            Su carro
          </h2>
          <p>1 producto.</p>
          {summary}
          <button type="button" className="btn btn--wide btn--big" onClick={() => go('despacho')}>
            Continuar con la compra
          </button>
        </section>
      )}

      {step === 'despacho' && (
        <section className="card stack" aria-labelledby="tp-titulo">
          <h2 id="tp-titulo" ref={titleRef} tabIndex={-1}>
            ¿Cómo quiere recibirlo?
          </h2>
          <fieldset className="fieldset">
            <legend className="sr-only">Forma de entrega</legend>
            <label className="choice">
              <input type="radio" name="entrega" checked={delivery === 'domicilio'} onChange={() => setDelivery('domicilio')} />
              <span>
                <strong>Despacho a domicilio:</strong> {formatPrice(HOME_DELIVERY)}
              </span>
            </label>
            <label className="choice">
              <input type="radio" name="entrega" checked={delivery === 'retiro'} onChange={() => setDelivery('retiro')} />
              <span>
                <strong>Retiro en tienda:</strong> gratis
              </span>
            </label>
          </fieldset>
          {summary}
          <div aria-live="polite">
            {overBudget && (
              <p className="notice">
                El total pasa de los {formatPrice(budget)} que usted dijo. Puede elegir retiro, volver a comparar o dejar la
                compra.
              </p>
            )}
          </div>
          <button type="button" className="btn btn--wide btn--big" onClick={() => go('pago')}>
            Ir al pago
          </button>
        </section>
      )}

      {step === 'pago' && (
        <section className="card stack" aria-labelledby="tp-titulo">
          <h2 id="tp-titulo" ref={titleRef} tabIndex={-1}>
            Pago de prueba
          </h2>
          <p className="mic-state mic-state--off">
            <span aria-hidden="true">🔇</span>
            El micrófono está apagado mientras usted paga.
          </p>
          {summary}
          <p>Elija cómo termina este pago de prueba. No se cobra nada.</p>
          <div className="btn-stack">
            <button type="button" className="btn btn--wide btn--big" onClick={() => pay('aprobado')}>
              Confirmar el pago de prueba
            </button>
            <button type="button" className="btn btn--secondary btn--wide" onClick={() => pay('rechazado')}>
              Probar un pago rechazado
            </button>
            <button type="button" className="btn btn--secondary btn--wide" onClick={() => pay('pendiente')}>
              Probar un pago que queda pendiente
            </button>
          </div>
        </section>
      )}

      {step === 'resultado' && outcome && (
        <section className="card stack" aria-labelledby="tp-titulo">
          <h2 id="tp-titulo" ref={titleRef} tabIndex={-1}>
            {outcome === 'aprobado' && '✓ Pago de prueba aprobado'}
            {outcome === 'rechazado' && '✗ Pago de prueba rechazado'}
            {outcome === 'pendiente' && 'Pago de prueba pendiente'}
          </h2>
          {outcome === 'aprobado' && (
            <>
              <p>
                Comprobante de prueba: pedido <strong>{TEST_ORDER}</strong>. Pedido confirmado por la tienda de prueba.
              </p>
              {summary}
              <p className="soft">
                En una tienda real, guarde el número de pedido y el comprobante que le envían. Aquí no se cobró nada.
              </p>
            </>
          )}
          {outcome === 'rechazado' && (
            <p>
              No se hizo ningún cargo. En una tienda real, revise los datos y el saldo antes de intentar de nuevo, o use
              otro medio de pago.
            </p>
          )}
          {outcome === 'pendiente' && (
            <p>
              El pago no quedó confirmado. En una tienda real: no pague de nuevo todavía. Revise Mis pedidos y su
              comprobante o su banco. Así evita pagar dos veces.
            </p>
          )}
          <div className="btn-stack">
            {outcome !== 'aprobado' && (
              <button type="button" className="btn btn--wide" onClick={() => go('pago')}>
                Intentar el pago de nuevo
              </button>
            )}
            <button type="button" className={outcome === 'aprobado' ? 'btn btn--wide' : 'btn btn--secondary btn--wide'} onClick={onFinish}>
              Terminar la práctica
            </button>
          </div>
        </section>
      )}

      {step !== 'resultado' && (
        <button type="button" className="btn btn--secondary btn--wide" onClick={onCancel} data-focus-fallback>
          Dejar la compra: no se cobra nada
        </button>
      )}
    </>
  );
}
