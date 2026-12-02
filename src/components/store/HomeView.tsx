import { CATEGORY_ICONS } from '../../lib/practiceData.ts';
import { GuideTarget } from '../GuideTarget.tsx';
import { ViewTitle } from '../ViewTitle.tsx';

interface HomeViewProps {
  query: string;
  categories: string[];
  onQueryChange: (value: string) => void;
  onSearch: () => void;
  onCategory: (category: string) => void;
  onAll: () => void;
}

/** Paso 1: inicio de la tienda, con buscador y categorías grandes. */
export function HomeView({ query, categories, onQueryChange, onSearch, onCategory, onAll }: HomeViewProps) {
  return (
    <>
      <ViewTitle docTitle="Inicio de la tienda">¿Qué quiere comprar hoy?</ViewTitle>

      <GuideTarget id="search">
        <form
          className="search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault();
            onSearch();
          }}
        >
          <div className="field">
            <label htmlFor="buscar">Buscador: escriba aquí lo que quiere comprar</label>
            <input
              id="buscar"
              className="input"
              type="search"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              enterKeyHint="search"
              aria-describedby="buscar-ejemplo"
            />
            <p id="buscar-ejemplo" className="soft hint">
              Por ejemplo: olla, lámpara o estufa.
            </p>
          </div>
          <button type="submit" className="btn btn--wide">
            <span aria-hidden="true">🔍</span>
            Buscar
          </button>
        </form>
      </GuideTarget>

      <section aria-labelledby="categorias-titulo" className="section">
        <h2 id="categorias-titulo">O elija una categoría</h2>
        <ul className="categories" role="list">
          {categories.map((category) => (
            <li key={category}>
              <button type="button" className="btn btn--secondary category" onClick={() => onCategory(category)}>
                <span className="category__icon" aria-hidden="true">
                  {CATEGORY_ICONS[category] ?? '🛒'}
                </span>
                {category}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn--secondary btn--wide" onClick={onAll}>
          Ver todos los productos
        </button>
      </section>
    </>
  );
}
