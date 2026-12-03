import {
  checkPurchase,
  DELIVERY_TEXT,
  orderMessage,
  permissionMessage,
  refusalText,
  TEST_CARD,
  whatsappLink,
  type FamilyPlan,
  type Order,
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
  onBuy: () => void;
  onOther: () => void;
}

/**
 * «¿Lo compro?»: el resumen de la compra, con quién paga y cuánto queda del mes.
 * La persona dice que sí (a Javiera o con el botón) y la compra se hace aquí mismo.
 * Si una regla de la familia no se cumple, no hay botón para comprar: hay uno para pedir permiso.
 */
export function PurchaseScreen({ quote, plan, orders, onBuy, onOther }: PurchaseScreenProps) {
  // Las reglas se miran con el permiso vigente: si la familia sube el tope, la pantalla cambia sola.
  const check = checkPurchase(plan, orders, quote.store, quote.total, new Date());
  const reason = check.refusal ? refusalText(check.refusal, plan, check, quote.storeName) : '';
  const spoken = check.ok
    ? [
        `${quote.product}, en ${quote.storeName}. Total ${priceInWords(quote.total)}, con el despacho a su casa.`,
        `Lo paga ${plan.familyName}, con su permiso de compras. ¿Lo compro?`,
      ]
    : [`Esta compra necesita permiso. ${reason}`];
  useAutoSpeak(spoken, `compra-${quote.id}-${check.ok ? 'si' : 'no'}`);

  const summary = (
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
  );

  if (!check.ok) {
    return (
      <>
        <div className="screen-body">
          <ViewTitle key={`permiso-${quote.id}`} docTitle="Necesita permiso" className="q">
            Esta compra necesita permiso
          </ViewTitle>
          <p className="lead">{reason}</p>
          <p className="elder-hint optional">
            {quote.product} en {quote.storeName}: {formatPrice(quote.total)}.
          </p>
        </div>
        <div className="screen-actions">
          <a
            className="yes"
            href={whatsappLink(plan.familyPhone, permissionMessage(plan, quote, reason))}
            target="_blank"
            rel="noopener noreferrer"
          >
            Pedirle permiso a {plan.familyName}
            <span className="sr-only"> (abre WhatsApp)</span>
          </a>
          <button type="button" className="no" onClick={onOther}>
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
        <p className="big-card__what buy-what">{quote.product}</p>
        {summary}
        <p className="elder-hint">
          Lo paga <strong>{plan.familyName}</strong>, con su permiso de compras. Le quedan {formatPrice(check.available)} este mes.
        </p>
      </div>
      <div className="screen-actions">
        <button type="button" className="yes" onClick={onBuy}>
          Sí, comprar
        </button>
        <button type="button" className="no" onClick={onOther}>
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
    plan ? `${plan.familyName} lo puede ver en su pantalla.` : '',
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
          Pagado: {formatPrice(order.total)}, con la tarjeta de {plan?.familyName ?? 'su familia'}.
          <span className="optional-xs">
            {' '}
            ({TEST_CARD.brand} de prueba terminada en {TEST_CARD.last4}.)
          </span>
        </p>
      </div>
      <div className="screen-actions">
        <button type="button" className="yes" onClick={onHome}>
          Volver al inicio
        </button>
        {plan && (
          <a className="no" href={whatsappLink(plan.familyPhone, orderMessage(plan, order))} target="_blank" rel="noopener noreferrer">
            Avisarle a {plan.familyName}
            <span className="sr-only"> (abre WhatsApp)</span>
          </a>
        )}
        <p className="elder-hint optional-xs">{TEST_NOTE}</p>
      </div>
    </>
  );
}
