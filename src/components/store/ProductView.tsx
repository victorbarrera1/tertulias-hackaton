import { formatPrice, formatRating, shippingText } from '../../lib/format.ts';
import type { Product } from '../../types.ts';
import { GuideTarget } from '../GuideTarget.tsx';
import { ViewTitle } from '../ViewTitle.tsx';

interface ProductViewProps {
  product: Product;
  onAdd: () => void;
  onBack: () => void;
}

/** Paso 3: detalle de un producto. */
export function ProductView({ product, onAdd, onBack }: ProductViewProps) {
  return (
    <>
      <ViewTitle docTitle={product.name}>{product.name}</ViewTitle>

      <div className="card product">
        <div className="product__icon" aria-hidden="true">
          {product.icon}
        </div>
        <div className="product__info">
          {product.oldPrice !== undefined && (
            <p className="soft product__old">
              Antes: <del>{formatPrice(product.oldPrice)}</del>
            </p>
          )}
          <p className="price">
            {product.oldPrice !== undefined ? 'Ahora: ' : 'Precio: '}
            {formatPrice(product.price)}
          </p>
          <p>
            <span aria-hidden="true">🚚 </span>
            {shippingText(product.shippingDays)}
          </p>
          <p>
            <span aria-hidden="true">★ </span>
            Valoración: {formatRating(product.rating)} de 5
          </p>
          <p>{product.description}</p>
        </div>
      </div>

      <div className="btn-stack section">
        <GuideTarget id="add-to-cart">
          <button type="button" className="btn btn--wide" onClick={onAdd}>
            <span aria-hidden="true">🛒</span>
            Agregar al carro
          </button>
        </GuideTarget>
        <GuideTarget id="back-to-results">
          <button type="button" className="btn btn--secondary btn--wide" onClick={onBack}>
            <span aria-hidden="true">←</span>
            Volver a los resultados
          </button>
        </GuideTarget>
      </div>
    </>
  );
}
