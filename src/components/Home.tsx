import { useState, type FormEvent, type ReactNode } from 'react';
import { storeNames, uiTexts } from '../data/index.ts';
import { formatDay } from '../lib/compare.ts';
import type { CatalogProduct } from '../types.ts';
import { ListenButton } from './ListenButton.tsx';
import { ViewTitle } from './ViewTitle.tsx';
import { VoiceToggle } from './VoiceToggle.tsx';

interface HomeProps {
  products: CatalogProduct[];
  /** Fecha de la revisión de precios. */
  capturedAt: string;
  /** Productos que coinciden con la última búsqueda, si son más de uno. */
  matches: CatalogProduct[];
  /** Lo último que se buscó y no se encontró. */
  notFound: string | null;
  voiceAuto: boolean;
  onVoiceAuto: (value: boolean) => void;
  onSearch: (query: string) => void;
  onPick: (productId: string) => void;
  /** Tarjeta del asistente de voz. */
  voice?: ReactNode;
}

/** Inicio: buscar escribiendo, elegir de la lista o hablar con la asistente. */
export function Home({
  products,
  capturedAt,
  matches,
  notFound,
  voiceAuto,
  onVoiceAuto,
  onSearch,
  onPick,
  voice,
}: HomeProps) {
  const [query, setQuery] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(query);
  };

  const several = matches.length > 1;
  const list = several ? matches : products;

  return (
    <>
      <ViewTitle docTitle="Inicio">¿Qué quiere comprar?</ViewTitle>
      <p className="lead">{uiTexts.home.intro}</p>

      <form className="search" onSubmit={submit} role="search">
        <div className="field">
          <label className="label" htmlFor="busqueda">
            Producto que busca
          </label>
          <input
            id="busqueda"
            className="input"
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Por ejemplo: tostador"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <button type="submit" className="btn btn--wide btn--big">
          <span aria-hidden="true">🔍</span>
          Buscar
        </button>
      </form>

      <div aria-live="polite">
        {notFound !== null && (
          <p className="notice">
            <strong>No encontramos «{notFound}».</strong> {uiTexts.home.notFound}
          </p>
        )}
        {several && (
          <p className="notice">
            <strong>{uiTexts.home.several}</strong>
          </p>
        )}
      </div>

      <section aria-labelledby="lista-titulo" className="section">
        <h2 id="lista-titulo">{several ? '¿Cuál de estos busca?' : 'Productos que revisamos'}</h2>
        {!several && <p>{uiTexts.home.pick}</p>}
        <ul className="products" role="list">
          {list.map((product) => (
            <li key={product.id}>
              <button type="button" className="product-card" onClick={() => onPick(product.id)}>
                <span className="product-card__icon" aria-hidden="true">
                  {product.icon}
                </span>
                <span className="product-card__name">{product.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {voice}

      <section aria-labelledby="voz-titulo" className="section stack">
        <h2 id="voz-titulo">Lectura en voz alta</h2>
        <VoiceToggle checked={voiceAuto} onChange={onVoiceAuto} />
        <ListenButton
          id="home"
          texts={[uiTexts.home.intro, uiTexts.home.pick]}
          label="Escuchar esta explicación"
          className="btn btn--secondary btn--wide"
        />
      </section>

      <p className="soft">
        Precios de {storeNames()}, revisados el {formatDay(capturedAt)}. No son precios en vivo.
      </p>
    </>
  );
}
