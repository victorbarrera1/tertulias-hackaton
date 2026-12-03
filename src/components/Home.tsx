import { useEffect, useRef, useState, type FormEvent } from 'react';
import { APP_NAME, uiTexts } from '../data/index.ts';
import type { CatalogProduct } from '../types.ts';
import { BagIcon, LogoMark } from './Icons.tsx';
import { MicIcon } from './MicIcon.tsx';
import { ProductTiles } from './ProductTiles.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface HomeProps {
  products: CatalogProduct[];
  /** Productos que coinciden con la última búsqueda, si son más de uno. */
  matches: CatalogProduct[];
  /** Lo último que se buscó y no se encontró. */
  notFound: string | null;
  /** La persona pidió ver qué productos hay. */
  showCatalog: boolean;
  /** La persona eligió «Prefiero escribir». */
  writing: boolean;
  /** El navegador no dio el micrófono: se avisa y se sigue por escrito. */
  micBlocked: boolean;
  /** Cambia cuando el buscador debe recibir el foco. */
  focusSearch: number;
  /** Muestra la entrada a la hoja de prueba del equipo. */
  teamEntry: boolean;
  onTalk: () => void;
  onWrite: () => void;
  onCover: () => void;
  onSearch: (query: string) => void;
  onShowCatalog: () => void;
  onHideCatalog: () => void;
  onPick: (productId: string) => void;
  /** Escribirle a la agente, sin micrófono. El mensaje viaja al proveedor: antes se muestra el aviso. */
  onChat: () => void;
  onHelp: () => void;
  onPrivacy: () => void;
  onTeam: () => void;
  /** Ver el menú de cuadros con los productos. */
  onProducts: () => void;
}

/**
 * Inicio. Cada vista cabe en la pantalla, sin deslizar:
 *   - Portada: un botón principal, «Conversar con Javiera»; una alternativa discreta, «Escribir»; y el
 *     cuadro «Ver productos», para quien prefiere tocar. Las instrucciones aparecen cuando se piden.
 *   - Escribir: un recuadro y un botón.
 *   - Productos: la lista corta, cuando la persona la pide.
 */
export function Home({
  products,
  matches,
  notFound,
  showCatalog,
  writing,
  micBlocked,
  focusSearch,
  teamEntry,
  onTalk,
  onWrite,
  onCover,
  onSearch,
  onShowCatalog,
  onHideCatalog,
  onPick,
  onChat,
  onHelp,
  onPrivacy,
  onTeam,
  onProducts,
}: HomeProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Al abrir el buscador, o si el micrófono no se pudo usar, el recuadro recibe el foco.
  const several = matches.length > 1;
  const listing = writing && (several || showCatalog);
  useEffect(() => {
    if (writing && !listing) inputRef.current?.focus();
  }, [writing, listing, focusSearch]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(query);
  };

  if (!writing) {
    return (
      <>
        <ViewTitle docTitle="Inicio" className="brand">
          <LogoMark size={40} />
          <span>{APP_NAME}</span>
        </ViewTitle>
        <div className="cover">
          {/* En pantallas anchas, al lado del botón: de qué se trata, en dos frases. Sin instrucciones. */}
          <section className="cover__story" aria-labelledby="de-que-se-trata">
            <h2 id="de-que-se-trata" className="cover__headline">
              Compre conversando, sin salir de aquí.
            </h2>
            <p className="cover__lead">Javiera compara precios de tiendas conocidas y le explica cada paso. {uiTexts.home.ask}</p>
          </section>
          <section className="cover__action" aria-label="Empezar">
            <div className="elder-center">
              {/* El único botón principal. Antes de encender el micrófono, la página avisa quién procesa la voz. */}
              <button type="button" className="mic-ring" onClick={onTalk} aria-label={uiTexts.home.tap}>
                <span className="mic">
                  <MicIcon size={72} />
                </span>
              </button>
              <p className="elder-q" aria-hidden="true">
                {uiTexts.home.tap}
              </p>
              <p className="elder-sub cover__note">{uiTexts.home.ask}</p>
              <button type="button" className="link-quiet cover__write" onClick={onWrite}>
                Escribir
              </button>
            </div>
            {/* Para quien prefiere tocar en vez de hablar: el menú de cuadros, a un toque. */}
            <div className="tiles tiles--home tiles--one">
              <button type="button" className="tile tile--blue" onClick={onProducts}>
                <span className="tile__icon" aria-hidden="true">
                  <BagIcon size={30} />
                </span>
                <span className="tile__label">Ver productos</span>
              </button>
            </div>
            <div className="quiet-row">
              <button type="button" className="link-quiet" onClick={onHelp}>
                Cómo funciona
              </button>
              <button type="button" className="link-quiet" onClick={onPrivacy}>
                Privacidad
              </button>
              {teamEntry && (
                <button type="button" className="link-quiet" onClick={onTeam}>
                  Hoja de prueba (equipo)
                </button>
              )}
            </div>
          </section>
        </div>
      </>
    );
  }

  if (listing) {
    const list = several ? matches : products;
    return (
      <>
        <div className="screen-body">
          <ViewTitle key="lista" docTitle="Productos" className="q">
            {several ? '¿Cuál de estos busca?' : '¿Cuál busca?'}
          </ViewTitle>
          <ProductTiles products={list} onPick={onPick} />
        </div>
        <button type="button" className="link-quiet" onClick={onHideCatalog}>
          Volver a escribir
        </button>
      </>
    );
  }

  return (
    <>
      <div className="screen-body">
        <ViewTitle key="escribir" docTitle="Buscar escribiendo" className="q">
          ¿Qué busca?
        </ViewTitle>
        <form className="search" onSubmit={submit} role="search" id="buscador">
          <label className="sr-only" htmlFor="busqueda">
            Producto que busca
          </label>
          <input
            ref={inputRef}
            id="busqueda"
            className="input input--big"
            type="search"
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Por ejemplo: tostador"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </form>
        {/* Buscar aquí no envía nada. Escribirle a Javiera sí: son dos cosas distintas. */}
        <p className="elder-hint search-note">{uiTexts.home.local}</p>
        <div aria-live="polite">
          {micBlocked && notFound === null && <p className="chip chip--warn">{uiTexts.voice.micBlocked}</p>}
          {notFound !== null && (
            <p className="chip chip--warn">
              <strong>No encontramos «{notFound}».</strong> {uiTexts.home.notFound}
            </p>
          )}
        </div>
      </div>
      <div className="screen-actions">
        <button type="submit" form="buscador" className="yes">
          Buscar
        </button>
        <button type="button" className="no" onClick={onShowCatalog}>
          Ver qué productos hay
        </button>
        <div className="quiet-row">
          <button type="button" className="link-quiet" onClick={onCover}>
            Volver al inicio
          </button>
          <button type="button" className="link-quiet" onClick={onChat}>
            Escribirle a Javiera
          </button>
        </div>
      </div>
    </>
  );
}
