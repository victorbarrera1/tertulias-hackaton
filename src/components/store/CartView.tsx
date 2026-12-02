import type { CartLine } from '../../lib/cart.ts';
import { formatPrice } from '../../lib/format.ts';
import type { Product } from '../../types.ts';
import { GuideTarget } from '../GuideTarget.tsx';
import { ViewTitle } from '../ViewTitle.tsx';

interface CartViewProps {
  lines: CartLine[];
  products: Product[];
  subtotal: number;
  onRemove: (productId: string) => void;
  onContinue: () => void;
  onKeepShopping: () => void;
}

/** Paso 4: el carro de compras. */
export function CartView({ lines, products, subtotal, onRemove, onContinue, onKeepShopping }: CartViewProps) {
  // La clave cambia cuando se quita un producto: el título vuelve a recibir el foco,
  // porque el botón «Quitar» que lo tenía ya no existe.
  if (lines.length === 0) {
    return (
      <>
        <ViewTitle key={0} docTitle="Su carro vacío">
          Su carro
        </ViewTitle>
        <div className="card stack">
          <p>
            <strong>Su carro está vacío.</strong>
          </p>
          <p>Vuelva al inicio y elija un producto.</p>
          <GuideTarget id="back-home">
            <button type="button" className="btn btn--wide" onClick={onKeepShopping}>
              <span aria-hidden="true">←</span>
              Volver al inicio
            </button>
          </GuideTarget>
        </div>
      </>
    );
  }

  return (
    <>
      <ViewTitle key={lines.length} docTitle="Su carro">
        Su carro
      </ViewTitle>
      <p>Revise lo que va a comprar.</p>

      <ul className="cart" role="list">
        {lines.map((line) => {
          const product = products.find((item) => item.id === line.productId);
          if (!product) return null;
          return (
            <li key={line.productId} className="card cart__line">
              <span className="cart__icon" aria-hidden="true">
                {product.icon}
              </span>
              <div className="cart__info">
                <p className="cart__name">{product.name}</p>
                <p>Cantidad: {line.quantity}</p>
                <p className="price price--small">{formatPrice(product.price * line.quantity)}</p>
              </div>
              <button type="button" className="btn btn--secondary cart__remove" onClick={() => onRemove(product.id)}>
                Quitar<span className="sr-only"> {product.name} del carro</span>
              </button>
            </li>
          );
        })}
      </ul>

      <dl className="summary card">
        <div className="summary__row summary__row--total">
          <dt>Total de productos</dt>
          <dd>{formatPrice(subtotal)}</dd>
        </div>
        <div className="summary__row">
          <dt>Despacho</dt>
          <dd>Se elige en el paso que sigue</dd>
        </div>
      </dl>

      <div className="btn-stack section">
        <GuideTarget id="cart-continue">
          <button type="button" className="btn btn--wide" onClick={onContinue}>
            Continuar con la compra
          </button>
        </GuideTarget>
        <button type="button" className="btn btn--secondary btn--wide" onClick={onKeepShopping}>
          <span aria-hidden="true">←</span>
          Seguir mirando productos
        </button>
      </div>
    </>
  );
}
