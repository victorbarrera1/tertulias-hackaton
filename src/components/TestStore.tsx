import { useState } from 'react';
import { formatPrice } from '../lib/format.ts';
import { ViewTitle } from './ViewTitle.tsx';

// Tienda de prueba del equipo. NO es una tienda real y no se cobra dinero.
// Sirve para ensayar una compra de punta a punta, un paso por pantalla. Como esta tienda es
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

export function TestStore({ item, price, budget, onStepChange, onResult, onCancel, onFinish }: TestStoreProps) {
  const [step, setStep] = useState<TestStoreStep>('producto');
  const [delivery, setDelivery] = useState<'retiro' | 'domicilio'>('domicilio');
  const [outcome, setOutcome] = useState<TestOutcome | null>(null);

  const shipping = delivery === 'domicilio' ? HOME_DELIVERY : 0;
  const total = price + shipping;
  const overBudget = budget !== null && total > budget;

  const go = (next: TestStoreStep) => {
    setStep(next);
    onStepChange(next);
  };

  const pay = (result: TestOutcome) => {
    setOutcome(result);
    onResult(result);
    go('resultado');
  };

  const label = <p className="chip chip--warn">Tienda de prueba: no se cobra nada</p>;
  const leave = (
    <button type="button" className="link-quiet" onClick={onCancel}>
      Dejar la compra
    </button>
  );

  if (step === 'producto') {
    return (
      <>
        <div className="screen-body">
          {label}
          <ViewTitle key="producto" docTitle="Tienda de prueba: producto" className="q">
            Agregue el producto al carro
          </ViewTitle>
          <section className="big-card" aria-label="Producto de prueba">
            <p className="big-card__what">{item}</p>
            <p className="big-price">{formatPrice(price)}</p>
            <p className="big-card__note">Revise que sea el modelo que eligió.</p>
          </section>
        </div>
        <div className="screen-actions">
          <button type="button" className="yes" onClick={() => go('carro')}>
            Agregar al carro
          </button>
          {leave}
        </div>
      </>
    );
  }

  if (step === 'carro') {
    return (
      <>
        <div className="screen-body">
          {label}
          <ViewTitle key="carro" docTitle="Tienda de prueba: carro" className="q">
            Su carro tiene 1 producto
          </ViewTitle>
          <section className="big-card" aria-label="Carro">
            <p className="big-card__what">{item}</p>
            <p className="big-price">{formatPrice(price)}</p>
            <p className="big-card__note">Revise que esté solo lo que eligió.</p>
          </section>
        </div>
        <div className="screen-actions">
          <button type="button" className="yes" onClick={() => go('despacho')}>
            Continuar
          </button>
          {leave}
        </div>
      </>
    );
  }

  if (step === 'despacho') {
    return (
      <>
        <div className="screen-body">
          {label}
          <ViewTitle key="despacho" docTitle="Tienda de prueba: despacho" className="q">
            ¿Cómo lo recibe?
          </ViewTitle>
          <fieldset className="fieldset">
            <legend className="sr-only">Forma de entrega</legend>
            <label className="choice">
              <input type="radio" name="entrega" checked={delivery === 'domicilio'} onChange={() => setDelivery('domicilio')} />
              <span>
                <strong>Despacho:</strong> {formatPrice(HOME_DELIVERY)}
              </span>
            </label>
            <label className="choice">
              <input type="radio" name="entrega" checked={delivery === 'retiro'} onChange={() => setDelivery('retiro')} />
              <span>
                <strong>Retiro:</strong> gratis
              </span>
            </label>
          </fieldset>
          <p className="total-line" aria-live="polite">
            Total: <strong>{formatPrice(total)}</strong>
            {overBudget && <span> · Pasa de los {formatPrice(budget)} que usted dijo.</span>}
          </p>
        </div>
        <div className="screen-actions">
          <button type="button" className="yes" onClick={() => go('pago')}>
            Ir al pago
          </button>
          {leave}
        </div>
      </>
    );
  }

  if (step === 'pago') {
    return (
      <>
        <div className="screen-body">
          {label}
          <ViewTitle key="pago" docTitle="Tienda de prueba: pago" className="q">
            ¿Paga {formatPrice(total)}?
          </ViewTitle>
          <p className="lead">Revise el total y confirme usted.</p>
          <p className="elder-hint optional-xs">Micrófono apagado. Aquí no se escribe ningún dato.</p>
        </div>
        <div className="screen-actions">
          <button type="button" className="yes" onClick={() => pay('aprobado')}>
            Confirmar el pago de prueba
          </button>
          <button type="button" className="no" onClick={onCancel}>
            Dejar la compra
          </button>
          <div className="quiet-row">
            <button type="button" className="link-quiet" onClick={() => pay('rechazado')}>
              Pago rechazado
            </button>
            <button type="button" className="link-quiet" onClick={() => pay('pendiente')}>
              Pago pendiente
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="screen-body">
        {label}
        <ViewTitle key={`resultado-${outcome}`} docTitle="Tienda de prueba: resultado" className="q">
          {outcome === 'aprobado' && '✓ Pago de prueba aprobado'}
          {outcome === 'rechazado' && '✗ Pago de prueba rechazado'}
          {outcome === 'pendiente' && 'Pago de prueba pendiente'}
        </ViewTitle>
        {outcome === 'aprobado' && (
          <p className="lead">
            Pedido <strong>{TEST_ORDER}</strong>, por {formatPrice(total)}. Pedido confirmado por la tienda de prueba. En una
            tienda real, guarde el número de pedido.
          </p>
        )}
        {outcome === 'rechazado' && (
          <p className="lead">No se hizo ningún cargo. En una tienda real, revise los datos antes de intentar de nuevo.</p>
        )}
        {outcome === 'pendiente' && (
          <p className="lead">
            En una tienda real: no pague de nuevo todavía. Revise Mis pedidos y su comprobante. Así evita pagar dos veces.
          </p>
        )}
      </div>
      <div className="screen-actions">
        {outcome !== 'aprobado' && (
          <button type="button" className="yes" onClick={() => go('pago')}>
            Intentar el pago de nuevo
          </button>
        )}
        <button type="button" className={outcome === 'aprobado' ? 'yes' : 'no'} onClick={onFinish}>
          Terminar la práctica
        </button>
      </div>
    </>
  );
}
