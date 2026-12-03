import {
  approvalFor,
  checkPurchase,
  PAYMENT_TITLES,
  PAYMENT_WORDS,
  refusalText,
  TEST_NOTE,
  type FamilyPlan,
  type Order,
  type PermissionRequest,
  type Quote,
} from '../lib/family.ts';
import { latestRequest } from '../lib/familyStore.ts';
import { formatPrice } from '../lib/format.ts';
import { priceInWords } from '../lib/priceWords.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import { ListenButton } from './ListenButton.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface PurchaseScreenProps {
  quote: Quote;
  plan: FamilyPlan;
  orders: Order[];
  requests: PermissionRequest[];
  /** Se está pagando: los botones esperan. */
  paying: boolean;
  /** El último pago no se pudo hacer, en una frase. */
  payError: string | null;
  onBuy: () => void;
  /** Después de un pago que no se hizo: pedir una propuesta nueva. Nunca reintenta sola. */
  onRetry: () => void;
  onAsk: () => void;
  onOther: () => void;
}

/**
 * «¿Lo compro?»: el resumen de la compra, con quién paga y cuánto queda del mes.
 * La persona dice que sí (a Javiera o con el botón) y la compra se hace aquí mismo.
 * Si una regla de la familia no se cumple, no hay botón para comprar: hay uno para pedir permiso,
 * y la solicitud llega a la pantalla de la familia. Nadie sale de la página.
 */
export function PurchaseScreen({ quote, plan, orders, requests, paying, payError, onBuy, onRetry, onAsk, onOther }: PurchaseScreenProps) {
  // Las reglas se miran con el permiso vigente: si la familia aprueba o sube el tope, la pantalla cambia sola.
  const now = new Date();
  const approval = approvalFor(requests, quote.offerId, quote.total, now);
  const check = checkPurchase(plan, orders, quote.store, quote.total, now, approval !== undefined);
  const request = latestRequest(requests, quote.offerId, quote.total, now);
  const reason = check.refusal ? refusalText(check.refusal, plan, check, quote.storeName) : '';
  const canAsk = check.refusal === 'tope' || check.refusal === 'presupuesto';
  const waiting = !check.ok && request?.status === 'pendiente';
  const denied = !check.ok && request?.status === 'rechazada';

  const spoken = check.ok
    ? [
        `${quote.product}, en ${quote.storeName}. Total ${priceInWords(quote.total)}, con el despacho${quote.serviceShipping ? ' de prueba' : ''}.`,
        TEST_NOTE,
        approval ? `${plan.familyName} aprobó esta compra. ¿Lo compro?` : `Usa el permiso de compras de ${plan.familyName}. ¿Lo compro?`,
      ]
    : waiting
      ? [`Le pedimos permiso a ${plan.familyName}. Cuando apruebe, aquí aparece Sí, comprar.`]
      : [`Esta compra necesita permiso. ${reason}`];
  useAutoSpeak(spoken, `compra-${quote.id}-${check.ok ? 'si' : waiting ? 'espera' : 'no'}`);

  if (!check.ok) {
    const showAsk = canAsk && !waiting && !denied;
    return (
      <>
        <div className="screen-body">
          <ViewTitle key={`permiso-${quote.id}-${waiting ? 'espera' : 'no'}`} docTitle="Necesita permiso" className="q">
            {waiting ? `Esperando a ${plan.familyName}` : 'Esta compra necesita permiso'}
          </ViewTitle>
          {waiting ? (
            <p className="lead" role="status">
              Le pedimos permiso. Cuando {plan.familyName} apruebe en su pantalla, aquí aparece «Sí, comprar».
            </p>
          ) : (
            <p className="lead">{denied ? `${plan.familyName} no aprobó esta compra.` : reason}</p>
          )}
          <p className="elder-hint optional">
            {quote.product} en {quote.storeName}: {formatPrice(quote.total)}.
          </p>
        </div>
        <div className="screen-actions">
          {showAsk && (
            <button type="button" className="yes" onClick={onAsk}>
              Pedirle permiso a {plan.familyName}
            </button>
          )}
          <button type="button" className={showAsk ? 'no' : 'yes'} onClick={onOther}>
            Ver otra opción
          </button>
          <p className="elder-hint optional-xs">No se hizo ningún cargo.</p>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="screen-body">
        <ViewTitle key={`compra-${quote.id}`} docTitle="¿Lo compro?" className="q">
          ¿Lo compro?
        </ViewTitle>
        {paying && (
          <p className="sr-only" role="status">
            Un momento, estoy pidiendo el pago de prueba.
          </p>
        )}
        <p className="big-card__what buy-what">{quote.product}</p>
        <dl className="summary buy-summary">
          <div className="summary__row">
            <dt>{quote.storeName}</dt>
            <dd>{formatPrice(quote.price)}</dd>
          </div>
          <div className="summary__row">
            <dt>{quote.serviceShipping ? 'Despacho de prueba' : 'Despacho'}</dt>
            <dd>{formatPrice(quote.shipping)}</dd>
          </div>
          <div className="summary__row summary__row--total">
            <dt>Total</dt>
            <dd>{formatPrice(quote.total)}</dd>
          </div>
        </dl>
        {payError ? (
          <p className="chip chip--warn" role="alert">
            {payError}
          </p>
        ) : (
          <p className="elder-hint" role="status">
            {approval ? (
              <strong>{plan.familyName} aprobó esta compra.</strong>
            ) : (
              <>
                Usa el permiso de <strong>{plan.familyName}</strong>. Le quedan {formatPrice(check.available)} este mes.
              </>
            )}
          </p>
        )}
      </div>
      <div className="screen-actions">
        {/* Después de un pago que no se hizo, el motivo queda a la vista y nada se reintenta solo. */}
        {payError ? (
          <button type="button" className="yes" onClick={onRetry}>
            Pedir de nuevo
          </button>
        ) : (
          <button type="button" className="yes" onClick={onBuy} aria-disabled={paying} data-busy={paying || undefined}>
            {paying ? 'Un momento…' : 'Sí, comprar'}
          </button>
        )}
        <button type="button" className="no" onClick={onOther} aria-disabled={paying} data-busy={paying || undefined}>
          No, volver
        </button>
        {/* Que es una prueba se ve siempre. En teléfonos bajos, el detalle lo dice «Escuchar». */}
        <p className="elder-hint test-note">
          <strong>
            Compra de prueba<span className="optional-xs">:</span>
          </strong>
          <span className="optional-xs"> no se cobra dinero real</span>
          <span className="optional"> ni se envía un pedido a la tienda</span>.{' '}
          <ListenButton id={`compra-${quote.id}`} texts={spoken} label="Escuchar" stopLabel="Detener" className="link-inline link-inline--tight" />
        </p>
      </div>
    </>
  );
}

interface OrderDoneProps {
  order: Order;
  plan: FamilyPlan | null;
  /** Se está consultando el estado del pago. */
  checking: boolean;
  /** Consultar el estado de un pago sin confirmar. Nunca paga de nuevo. */
  onRecheck: () => void;
  onHome: () => void;
}

/**
 * Qué pasó después del «sí», con las mismas palabras que dice Javiera y que ve la familia.
 * Nunca dice «comprado», «pagado» ni una fecha de entrega: esta demostración no envía un pedido
 * a la tienda. La persona no salió de la página en ningún momento.
 */
export function OrderDone({ order, plan, checking, onRecheck, onHome }: OrderDoneProps) {
  const words = PAYMENT_WORDS[order.payment];
  const uncertain = order.payment === 'sin-confirmar';
  const spoken = [
    words,
    `${order.product}, en ${order.storeName}.`,
    uncertain ? 'Guardé la referencia para consultar, sin cobrar de nuevo.' : plan ? `${plan.familyName} lo ve en su pantalla.` : '',
  ].filter((line) => line !== '');
  useAutoSpeak(spoken, `pedido-${order.id}-${order.payment}`);

  return (
    <>
      <div className="screen-body">
        <ViewTitle key={`pedido-${order.id}-${order.payment}`} docTitle={PAYMENT_TITLES[order.payment]} className="q q--state">
          {PAYMENT_TITLES[order.payment]}
        </ViewTitle>
        <p className="lead" role="status">
          {order.payment === 'confirmado' && 'Esta demostración no envía un pedido a la tienda.'}
          {order.payment === 'sin-confirmar' && 'No hace falta que lo repita. Guardé la referencia para consultar, sin cobrar de nuevo.'}
          {order.payment === 'simulado' && 'Fue en este aparato. No se pagó nada y no se envió un pedido a la tienda.'}
        </p>
        <p className="order-number">Referencia {order.id}</p>
        <p className="elder-hint">
          {order.product}, en {order.storeName}: {formatPrice(order.total)} de prueba.{' '}
          {order.payment === 'confirmado' && plan ? `${plan.familyName} puede ver el comprobante en su pantalla.` : ''}
          {order.payment === 'simulado' && plan ? `${plan.familyName} lo ve en su pantalla.` : ''}
        </p>
      </div>
      <div className="screen-actions">
        {uncertain && (
          <button type="button" className="yes" onClick={onRecheck} disabled={checking}>
            {checking ? 'Consultando…' : 'Consultar de nuevo'}
          </button>
        )}
        <button type="button" className={uncertain ? 'no' : 'yes'} onClick={onHome}>
          Volver al inicio
        </button>
        <p className="elder-hint optional-xs">
          <ListenButton id={`pedido-${order.id}-${order.payment}`} texts={spoken} label="Escuchar" stopLabel="Detener" className="link-inline" />
        </p>
      </div>
    </>
  );
}
