import type { CartLine, Delivery } from '../../lib/cart.ts';
import { formatPrice, shippingText } from '../../lib/format.ts';
import type { Product } from '../../types.ts';
import { GuideTarget } from '../GuideTarget.tsx';
import { ViewTitle } from '../ViewTitle.tsx';

/** Un aviso que llegó después de comprar. La persona lo abre cuando quiere. */
export interface DoneNotice {
  icon: string;
  text: string;
  openLabel: string;
  onOpen: () => void;
}

interface DoneViewProps {
  orderNumber: string;
  lines: CartLine[];
  products: Product[];
  delivery: Delivery;
  days: number;
  total: number;
  continueLabel: string;
  /** Si hay un aviso sin abrir, se muestra en lugar del botón para continuar. */
  notice: DoneNotice | null;
  onContinue: () => void;
}

/** Paso 7: confirmación de la compra de práctica. */
export function DoneView({
  orderNumber,
  lines,
  products,
  delivery,
  days,
  total,
  continueLabel,
  notice,
  onContinue,
}: DoneViewProps) {
  return (
    <>
      <ViewTitle docTitle="Compra de práctica lista">
        <span aria-hidden="true">✓ </span>
        Su compra de práctica está lista
      </ViewTitle>

      <p className="notice">
        <strong>No se cobró nada.</strong> Todo fue de práctica.
      </p>

      <div className="card stack">
        <p>
          Número de pedido: <strong className="order-number">{orderNumber}</strong>
        </p>
        <ul className="done__list">
          {lines.map((line) => {
            const product = products.find((item) => item.id === line.productId);
            if (!product) return null;
            return (
              <li key={line.productId}>
                <span aria-hidden="true">{product.icon} </span>
                {product.name}
                {line.quantity > 1 ? ` (cantidad: ${line.quantity})` : ''}
              </li>
            );
          })}
        </ul>
        <p>
          Total: <strong>{formatPrice(total)}</strong>
        </p>
        <p>{delivery === 'home' ? `Despacho a su casa. ${shippingText(days)}.` : 'Retiro en la tienda.'}</p>
      </div>

      {/* data-focus-fallback: al cerrar un aviso, el foco llega al botón que sigue. */}
      <div className="section">
        {notice ? (
          <GuideTarget id="open-notice">
            <div className="incoming">
              <p className="incoming__text">
                <span aria-hidden="true">{notice.icon} </span>
                {notice.text}
              </p>
              <button type="button" className="btn btn--wide" onClick={notice.onOpen} data-focus-fallback>
                {notice.openLabel}
              </button>
            </div>
          </GuideTarget>
        ) : (
          <GuideTarget id="done-continue">
            <button type="button" className="btn btn--wide" onClick={onContinue} data-focus-fallback>
              {continueLabel}
            </button>
          </GuideTarget>
        )}
      </div>
    </>
  );
}
