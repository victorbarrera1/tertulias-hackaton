import { useEffect, useRef, useState, type FormEvent } from 'react';
import { APP_NAME, storeNames, uiTexts } from '../data/index.ts';
import { formatDay } from '../lib/compare.ts';
import type { CatalogProduct } from '../types.ts';
import { MicIcon } from './MicIcon.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface HomeProps {
  products: CatalogProduct[];
  /** Fecha de la revisión de precios. */
  capturedAt: string;
  /** Productos que coinciden con la última búsqueda, si son más de uno. */
  matches: CatalogProduct[];
  /** Lo último que se buscó y no se encontró. */
  notFound: string | null;
  /** La persona pidió ver qué productos hay. */
  showCatalog: boolean;
  /** La persona eligió «Prefiero escribir». */
  writing: boolean;
  /** Hay una conversación con Javiera abierta: el botón grande no se repite. */
  voiceActive: boolean;
  /** El navegador no dio el micrófono: se avisa y se sigue por escrito. */
  micBlocked: boolean;
  /** Cambia cuando el buscador debe recibir el foco. */
  focusSearch: number;
  onTalk: () => void;
  onWrite: () => void;
  onSearch: (query: string) => void;
  onShowCatalog: () => void;
  onPick: (productId: string) => void;
  /** Escribirle a la agente, sin micrófono. El mensaje viaja al proveedor. */
  onChat: () => void;
}

/**
 * Portada: un solo botón grande para hablar con Javiera, y «Prefiero escribir».
 * Los productos aparecen cuando la persona los pide.
 */
export function Home({
  products,
  capturedAt,
  matches,
  notFound,
  showCatalog,
  writing,
  voiceActive,
  micBlocked,
  focusSearch,
  onTalk,
  onWrite,
  onSearch,
  onShowCatalog,
  onPick,
  onChat,
}: HomeProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const wasWriting = useRef(writing);

  // Al tocar «Prefiero escribir», o si el micrófono no se pudo usar, el buscador se abre y recibe el foco.
  const lastFocus = useRef(focusSearch);
  useEffect(() => {
    if (writing && (!wasWriting.current || lastFocus.current !== focusSearch)) inputRef.current?.focus();
    wasWriting.current = writing;
    lastFocus.current = focusSearch;
  }, [writing, focusSearch]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(query);
  };

  const several = matches.length > 1;
  const list = several ? matches : showCatalog ? products : [];

  return (
    <>
      <ViewTitle docTitle="Inicio">{APP_NAME}</ViewTitle>

      {!voiceActive && (
        <div className="elder-center">
          {/* Un toque en el micrófono y Javiera empieza. El aviso sobre la voz está a la vista, antes de tocar. */}
          <button type="button" className="mic-ring" onClick={onTalk} aria-label="Toque para hablar con Javiera">
            <span className="mic">
              <MicIcon size={72} />
            </span>
          </button>
          <p className="elder-q" aria-hidden="true">
            {uiTexts.home.tap}
          </p>
          <p className="elder-sub">{uiTexts.home.ask}</p>
          <p className="elder-hint">{uiTexts.mic.short}</p>
        </div>
      )}

      {!writing && !voiceActive && (
        <button type="button" className="link-quiet" onClick={onWrite}>
          Prefiero escribir
        </button>
      )}

      {writing && !voiceActive && (
        <section aria-labelledby="escribir-titulo" className="stack">
          <h2 id="escribir-titulo">Buscar escribiendo</h2>
          {micBlocked && <p className="notice">{uiTexts.voice.micBlocked}</p>}
          <p>{uiTexts.home.intro}</p>
          <form className="search" onSubmit={submit} role="search">
            <div className="field">
              <label className="label" htmlFor="busqueda">
                Producto que busca
              </label>
              <input
                ref={inputRef}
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
          <button type="button" className="btn btn--secondary btn--wide" onClick={onShowCatalog}>
            ¿Qué productos puedo comparar?
          </button>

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

          {list.length > 0 && (
            <section aria-labelledby="lista-titulo">
              <h2 id="lista-titulo" tabIndex={-1}>
                {several ? '¿Cuál de estos busca?' : 'Productos que puede comparar'}
              </h2>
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
          )}
        </section>
      )}

      {writing && !voiceActive && (
        <section aria-labelledby="chat-titulo" className="card stack">
          <h2 id="chat-titulo">¿Prefiere escribirle a Javiera?</h2>
          <p>{uiTexts.mic.writeNote}</p>
          <button type="button" className="btn btn--secondary btn--wide" onClick={onChat}>
            Escribirle a la agente, sin micrófono
          </button>
        </section>
      )}

      {writing && !voiceActive && (
        <p className="soft">
          Precios de {storeNames()}, revisados el {formatDay(capturedAt)}. No son precios en vivo.
        </p>
      )}
    </>
  );
}
