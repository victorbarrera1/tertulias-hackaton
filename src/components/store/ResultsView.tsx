import { countText, formatPrice, formatRating, shippingText } from '../../lib/format.ts';
import type { Product } from '../../types.ts';
import { GuideTarget } from '../GuideTarget.tsx';
import { ViewTitle } from '../ViewTitle.tsx';

interface ResultsViewProps {
  title: string;
  /** Lo que la persona buscó, si llegó por el buscador. */
  searched: string | null;
  products: Product[];
  /** Producto de la tarea: es el que resalta el guía. */
  targetProductId: string | null;
  onOpen: (productId: string) => void;
  onAll: () => void;
  onBack: () => void;
}

function ProductCard({ product, onOpen }: { product: Product; onOpen: (productId: string) => void }) {
  return (
    <button type="button" className="product-card" onClick={() => onOpen(product.id)}>
      <span className="product-card__icon" aria-hidden="true">
        {product.icon}
      </span>
      <span className="product-card__body">
        <span className="product-card__name">{product.name}</span>
        <span className="product-card__price">
          <span className="sr-only">Precio: </span>
          {formatPrice(product.price)}
        </span>
        {product.oldPrice !== undefined && (
          <span className="soft">
            Antes: <del>{formatPrice(product.oldPrice)}</del>
          </span>
        )}
        <span className="soft">{shippingText(product.shippingDays)}</span>
        <span className="soft">
          <span aria-hidden="true">★ </span>
          <span className="sr-only">Valoración: </span>
          {formatRating(product.rating)} de 5
        </span>
      </span>
    </button>
  );
}

/** Paso 2: resultados de la búsqueda o de una categoría. */
export function ResultsView({ title, searched, products, targetProductId, onOpen, onAll, onBack }: ResultsViewProps) {
  return (
    <>
      <ViewTitle docTitle={title}>{title}</ViewTitle>

      {products.length > 0 ? (
        <>
          <p>
            Hay {countText(products.length, 'producto', 'productos')}. Toque un producto para ver su detalle.
          </p>
          <ul className="products" role="list">
            {products.map((product) => (
              <li key={product.id}>
                {product.id === targetProductId ? (
                  <GuideTarget id="target-product">
                    <ProductCard product={product} onOpen={onOpen} />
                  </GuideTarget>
                ) : (
                  <ProductCard product={product} onOpen={onOpen} />
                )}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="card stack">
          <p>
            <strong>No encontramos productos{searched ? ` para «${searched}»` : ''}.</strong>
          </p>
          <p>Pruebe con otra palabra. También puede ver todos los productos.</p>
          <button type="button" className="btn btn--wide" onClick={onAll}>
            Ver todos los productos
          </button>
        </div>
      )}

      <div className="section">
        <GuideTarget id="back-home">
          <button type="button" className="btn btn--secondary btn--wide" onClick={onBack}>
            <span aria-hidden="true">←</span>
            Volver al inicio
          </button>
        </GuideTarget>
      </div>
    </>
  );
}
