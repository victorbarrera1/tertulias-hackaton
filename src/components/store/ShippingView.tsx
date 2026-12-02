import { HOME_DELIVERY_COST, type Delivery } from '../../lib/cart.ts';
import { formatPrice, shippingText } from '../../lib/format.ts';
import { PRACTICE_PERSON } from '../../lib/practiceData.ts';
import { GuideTarget } from '../GuideTarget.tsx';
import { ViewTitle } from '../ViewTitle.tsx';

interface ShippingViewProps {
  delivery: Delivery;
  days: number;
  total: number;
  onDelivery: (delivery: Delivery) => void;
  onContinue: () => void;
  onBack: () => void;
}

/** Paso 5: despacho. Los datos son ficticios y ya vienen escritos. */
export function ShippingView({ delivery, days, total, onDelivery, onContinue, onBack }: ShippingViewProps) {
  return (
    <>
      <ViewTitle docTitle="Despacho">Despacho</ViewTitle>

      <p id="despacho-aviso" className="notice">
        <strong>Estos datos son de práctica y ya están escritos.</strong> No escriba datos reales.
      </p>

      <div className="card">
        <div className="field">
          <label htmlFor="despacho-nombre">Nombre</label>
          <input
            id="despacho-nombre"
            className="input"
            type="text"
            value={PRACTICE_PERSON.name}
            readOnly
            aria-describedby="despacho-aviso"
          />
        </div>
        <div className="field">
          <label htmlFor="despacho-direccion">Dirección</label>
          <textarea
            id="despacho-direccion"
            className="input input--area"
            rows={2}
            value={PRACTICE_PERSON.address}
            readOnly
            aria-describedby="despacho-aviso"
          />
        </div>
        <div className="field">
          <label htmlFor="despacho-telefono">Teléfono</label>
          <input
            id="despacho-telefono"
            className="input"
            type="text"
            value={PRACTICE_PERSON.phone}
            readOnly
            aria-describedby="despacho-aviso"
          />
        </div>
      </div>

      <fieldset className="choices section">
        <legend>¿Cómo quiere recibir su compra?</legend>
        <label className="choice">
          <input
            type="radio"
            name="despacho"
            value="home"
            checked={delivery === 'home'}
            onChange={() => onDelivery('home')}
          />
          <span>
            <strong>Despacho a su casa: {formatPrice(HOME_DELIVERY_COST)}</strong>
            <br />
            {shippingText(days)}.
          </span>
        </label>
        <label className="choice">
          <input
            type="radio"
            name="despacho"
            value="pickup"
            checked={delivery === 'pickup'}
            onChange={() => onDelivery('pickup')}
          />
          <span>
            <strong>Retiro en la tienda: gratis</strong>
            <br />
            Usted va a buscar su compra.
          </span>
        </label>
      </fieldset>

      <dl className="summary card">
        <div className="summary__row summary__row--total">
          <dt>Total a pagar</dt>
          <dd aria-live="polite">{formatPrice(total)}</dd>
        </div>
      </dl>

      <div className="btn-stack section">
        <GuideTarget id="shipping-continue">
          <button type="button" className="btn btn--wide" onClick={onContinue}>
            Continuar al pago
          </button>
        </GuideTarget>
        <button type="button" className="btn btn--secondary btn--wide" onClick={onBack}>
          <span aria-hidden="true">←</span>
          Volver al carro
        </button>
      </div>
    </>
  );
}
