import { shortName } from '../lib/format.ts';
import type { CatalogProduct } from '../types.ts';
import { ProductIcon } from './Icons.tsx';
import { MicIcon } from './MicIcon.tsx';

// Menú de cuadros grandes y de colores, uno por producto: un ícono y una o dos palabras.
// Se entiende sin leer mucho y se toca con un dedo. Cada cuadro lleva texto: el color nunca es la
// única señal. Los colores están en la paleta y su contraste lo comprueba tests/palette.test.ts.

const COLORS = ['blue', 'red', 'purple', 'teal', 'orange', 'pink'] as const;

// El nombre corto vive en src/lib/format.ts: también lo usa el saludo de Javiera.
export { shortName };

interface ProductTilesProps {
  products: CatalogProduct[];
  onPick: (productId: string) => void;
  /** Si viene, el último cuadro es «Preguntarle a Javiera». */
  onTalk?: () => void;
}

export function ProductTiles({ products, onPick, onTalk }: ProductTilesProps) {
  return (
    <div className="tiles">
      {products.map((product, index) => (
        <button
          key={product.id}
          type="button"
          className={`tile tile--${COLORS[index % COLORS.length]}`}
          // El nombre completo para el lector de pantalla empieza con el texto visible.
          aria-label={product.name}
          onClick={() => onPick(product.id)}
        >
          <span className="tile__icon" aria-hidden="true">
            <ProductIcon productId={product.id} size={44} />
          </span>
          <span className="tile__label">{shortName(product.name)}</span>
        </button>
      ))}
      {onTalk && (
        <button type="button" className="tile tile--talk" onClick={onTalk}>
          <span className="tile__icon" aria-hidden="true">
            <MicIcon size={36} />
          </span>
          <span className="tile__label">Preguntarle a Javiera</span>
        </button>
      )}
    </div>
  );
}
