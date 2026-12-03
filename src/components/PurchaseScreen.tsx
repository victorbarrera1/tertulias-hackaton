import {
  approvalFor,
  checkPurchase,
  DELIVERY_TEXT,
  refusalText,
  type FamilyPlan,
  type Order,
  type PermissionRequest,
  type Quote,
} from '../lib/family.ts';
import { formatPrice } from '../lib/format.ts';
import { priceInWords } from '../lib/priceWords.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import { ListenButton } from './ListenButton.tsx';
import { ViewTitle } from './ViewTitle.tsx';

const TEST_NOTE = 'Compra de prueba: no se cobra dinero real ni se hace el pedido en la tienda.';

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
  onAsk: () => void;
  onOther: () => void;
}

/**
 * «¿Lo compro?»: el resumen de la compra, con quién paga y cuánto queda del mes.
 * La persona dice que sí (a Javiera o con el botón) y la compra se hace aquí mismo.
 * Si una regla de la familia no se cumple, no hay botón para comprar: hay uno para pedir permiso,
 * y la solicitud llega a la pantalla de la familia. Nadie sale de la página.
 */
export function PurchaseScreen({ quote, plan, orders, requests, paying, payError, onBuy, onAsk, onOther }: PurchaseScreenProps) {
  // Las reglas se miran con el permiso vigente: si la familia aprueba o sube el tope, la pantalla cambia sola.
  const now = new Date();
  const approval = approvalFor(requests, quote.offerId, quote.total, now);
  const check = checkPurchase(plan, orders, quote.store, quote.total, now, approval !== undefined);
  const request = [...requests].reverse().find((item) => item.offerId === quote.offerId && item.total === quote.total && item.status !== 'usada');
  const reason = check.refusal ? refusalText(check.refusal, plan, check, quote.storeName) : '';
  const canAsk = check.refusal === 'tope' || check.refusal === 'presupuesto';
  const waiting = !check.ok && request?.status === 'pendiente';
  const denied = !check.ok && request?.status === 'rechazada';

  const spoken = check.ok
    ? [
        `${quote.product}, en ${quote.storeName}. Total ${priceInWords(quote.total)}, con el despacho a su casa.`,
        approval ? `${plan.familyName} aprobó esta compra. ¿Lo compro?` : `Lo paga el permiso de compras de ${plan.familyName}. ¿Lo compro?`,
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
          {paying ? 'Pagando…' : '¿Lo compro?'}
        </ViewTitle>
        <p className="big-card__what buy-what">{quote.product}</p>
        <dl className="summary buy-summary">
          <div className="summary__row">
            <dt>{quote.storeName}</dt>
            <dd>{formatPrice(quote.price)}</dd>
          </div>
          <div className="summary__row">
            <dt>Despacho a su casa</dt>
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
                Lo paga el permiso de <strong>{plan.familyName}</strong>. Le quedan {formatPrice(check.available)} este mes.
              </>
            )}
          </p>
        )}
      </div>
      <div className="screen-actions">
        <button type="button" className="yes" onClick={onBuy} disabled={paying}>
          {paying ? 'Pagando…' : 'Sí, comprar'}
        </button>
        <button type="button" className="no" onClick={onOther} disabled={paying}>
          No, volver
        </button>
        <p className="elder-hint optional-xs">
          {TEST_NOTE} <ListenButton id={`compra-${quote.id}`} texts={spoken} label="Escuchar" stopLabel="Detener" className="link-inline" />
        </p>
      </div>
    </>
  );
}

interface OrderDoneProps {
  order: Order;
  plan: FamilyPlan | null;
  onHome: () => void;
}

/** «Listo, quedó comprado». La persona no salió de la página en ningún momento. */
export function OrderDone({ order, plan, onHome }: OrderDoneProps) {
  const spoken = [
    `Listo. Quedó comprado: ${order.product}, en ${order.storeName}. Llega ${DELIVERY_TEXT} a su casa.`,
    plan ? `${plan.familyName} ya lo ve en su pantalla.` : '',
  ].filter((line) => line !== '');
  useAutoSpeak(spoken, `pedido-${order.id}`);

  return (
    <>
      <div className="screen-body">
        <ViewTitle key={`pedido-${order.id}`} docTitle="Compra lista" className="q">
          ✓ Listo, quedó comprado
        </ViewTitle>
        <p className="lead">
          {order.product}, en {order.storeName}. Llega <strong>{DELIVERY_TEXT}</strong> a su casa.
        </p>
        <p className="order-number">Pedido {order.id}</p>
        <p className="elder-hint">
          Pagado: {formatPrice(order.total)}, con el permiso de {plan?.familyName ?? 'su familia'}.{' '}
          {plan ? `${plan.familyName} ya lo ve en su pantalla.` : ''}
        </p>
      </div>
      <div className="screen-actions">
        <button type="button" className="yes" onClick={onHome}>
          Volver al inicio
        </button>
        <p className="elder-hint optional-xs">{TEST_NOTE}</p>
      </div>
    </>
  );
}
