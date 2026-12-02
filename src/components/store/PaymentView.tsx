import { formatPrice } from '../../lib/format.ts';
import { PRACTICE_CARD } from '../../lib/practiceData.ts';
import { GuideTarget } from '../GuideTarget.tsx';
import { ViewTitle } from '../ViewTitle.tsx';

interface PaymentViewProps {
  subtotal: number;
  deliveryCost: number;
  total: number;
  onPay: () => void;
  onBack: () => void;
}

/** Paso 6: pago con una tarjeta de práctica ya escrita. Nunca se escriben datos reales. */
export function PaymentView({ subtotal, deliveryCost, total, onPay, onBack }: PaymentViewProps) {
  return (
    <>
      <ViewTitle docTitle="Pago">Pago</ViewTitle>

      <p id="pago-aviso" className="notice">
        <strong>Esta es una tarjeta de práctica y ya está escrita.</strong> Aquí nunca se escriben datos reales de una
        tarjeta.
      </p>

      <div className="card practice-card">
        <p className="practice-card__title">
          <span aria-hidden="true">💳 </span>
          Tarjeta de práctica
        </p>
        <div className="field">
          <label htmlFor="pago-numero">Número de la tarjeta</label>
          <input
            id="pago-numero"
            className="input"
            type="text"
            value={PRACTICE_CARD.number}
            readOnly
            aria-describedby="pago-aviso"
          />
        </div>
        <div className="field">
          <label htmlFor="pago-nombre">Nombre en la tarjeta</label>
          <input
            id="pago-nombre"
            className="input"
            type="text"
            value={PRACTICE_CARD.holder}
            readOnly
            aria-describedby="pago-aviso"
          />
        </div>
        <div className="field-pair">
          <div className="field">
            <label htmlFor="pago-vence">Vence</label>
            <input
              id="pago-vence"
              className="input"
              type="text"
              value={PRACTICE_CARD.expires}
              readOnly
              aria-describedby="pago-aviso"
            />
          </div>
          <div className="field">
            <label htmlFor="pago-codigo">Código de seguridad</label>
            <input
              id="pago-codigo"
              className="input"
              type="text"
              value={PRACTICE_CARD.code}
              readOnly
              aria-describedby="pago-aviso"
            />
          </div>
        </div>
      </div>

      <dl className="summary card section">
        <div className="summary__row">
          <dt>Productos</dt>
          <dd>{formatPrice(subtotal)}</dd>
        </div>
        <div className="summary__row">
          <dt>Despacho</dt>
          <dd>{deliveryCost === 0 ? 'Gratis' : formatPrice(deliveryCost)}</dd>
        </div>
        <div className="summary__row summary__row--total">
          <dt>Total a pagar</dt>
          <dd>{formatPrice(total)}</dd>
        </div>
      </dl>

      <div className="btn-stack section">
        <GuideTarget id="pay">
          <button type="button" className="btn btn--wide" onClick={onPay}>
            Pagar {formatPrice(total)} con la tarjeta de práctica
          </button>
        </GuideTarget>
        <button type="button" className="btn btn--secondary btn--wide" onClick={onBack}>
          <span aria-hidden="true">←</span>
          Volver al despacho
        </button>
      </div>
    </>
  );
}
