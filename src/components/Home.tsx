import { useEffect, useRef, useState, type FormEvent } from 'react';
import { APP_NAME, stores, uiTexts } from '../data/index.ts';
import { chargeFor } from '../lib/family.ts';
import { formatPrice } from '../lib/format.ts';
import type { CatalogProduct } from '../types.ts';
import { BagIcon, CheckIcon, LogoMark, PencilIcon } from './Icons.tsx';
import { MicIcon } from './MicIcon.tsx';
import { ProductTiles, shortName } from './ProductTiles.tsx';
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
  /** Escribirle a la agente, sin micrófono. El mensaje viaja al proveedor. */
  onChat: () => void;
  onHelp: () => void;
  onPrivacy: () => void;
  onTeam: () => void;
  /** Quién puso el permiso de compras, si hay uno en este aparato. */
  familyName: string | null;
  onFamily: () => void;
  /** Ver el menú de cuadros con los productos. */
  onProducts: () => void;
}

/**
 * El ejemplo de la portada sale de los precios guardados: el producto, la tienda más barata y el total
 * con despacho son los que Javiera diría hoy. Si el hervidor no está, se usa el primer producto.
 */
function sampleSale(products: CatalogProduct[]) {
  const product = products.find((item) => item.id === 'hervidor') ?? products[0];
  const offer = product ? [...product.offers].sort((a, b) => a.price - b.price)[0] : undefined;
  if (!product || !offer) return null;
  return {
    product: shortName(product.name).toLowerCase(),
    store: stores[offer.store]?.name ?? offer.store,
    total: formatPrice(chargeFor(offer).total),
  };
}

/**
 * Inicio. Cada vista cabe en la pantalla, sin deslizar:
 *   - Portada: un círculo grande con el micrófono. Un toque y Javiera empieza.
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
  familyName,
  onFamily,
  onProducts,
}: HomeProps) {
  const [query, setQuery] = useState('');
  /** La persona quiere escribirle a la agente: primero se le explica adónde viaja el mensaje. */
  const [chatAsk, setChatAsk] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Al abrir el buscador, o si el micrófono no se pudo usar, el recuadro recibe el foco.
  const several = matches.length > 1;
  const listing = writing && (several || showCatalog);
  useEffect(() => {
    if (writing && !listing && !chatAsk) inputRef.current?.focus();
  }, [writing, listing, chatAsk, focusSearch]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(query);
  };

  if (!writing) {
    const sample = sampleSale(products);
    return (
      <>
        <ViewTitle docTitle="Inicio" className="brand">
          <LogoMark size={40} />
          <span>{APP_NAME}</span>
        </ViewTitle>
        <div className="cover">
          {/* En pantallas anchas, al lado del micrófono: cómo es una compra, con una conversación real. */}
          <section className="cover__story" aria-labelledby="como-se-compra">
            <h2 id="como-se-compra" className="cover__headline">
              Compre conversando, sin salir de aquí.
            </h2>
            {sample && (
            <ol className="talk" aria-label="Un ejemplo de compra">
              <li className="talk__msg talk__msg--you">
                <span className="talk__who">Usted</span>
                «Busco un {sample.product}.»
              </li>
              <li className="talk__msg talk__msg--her">
                <span className="talk__who">Javiera</span>
                «En {sample.store} conviene: {sample.total} con despacho. ¿Lo compro?»
              </li>
              <li className="talk__msg talk__msg--you">
                <span className="talk__who">Usted</span>
                «Sí.»
              </li>
              <li className="talk__done">
                <span className="talk__check">
                  <CheckIcon size={22} />
                </span>
                <span>
                  Listo, quedó comprado. Lo paga el permiso de {familyName ?? 'su familia'}.
                </span>
              </li>
            </ol>
            )}
          </section>
          <section className="cover__action" aria-label="Empezar">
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
              {familyName ? (
                <p className="elder-sub">
                  Puede comprar aquí mismo<span className="optional">, con el permiso de {familyName}</span>.
                </p>
              ) : (
                <p className="elder-sub">{uiTexts.home.ask}</p>
              )}
              {/* El aviso sobre la voz está siempre junto al micrófono, antes de encenderlo. */}
              <p className="elder-hint">{uiTexts.mic.short}</p>
            </div>
            <div className="tiles tiles--home">
              <button type="button" className="tile tile--purple" onClick={onWrite}>
                <span className="tile__icon" aria-hidden="true">
                  <PencilIcon size={30} />
                </span>
                <span className="tile__label">Prefiero escribir</span>
              </button>
              <button type="button" className="tile tile--blue" onClick={onProducts}>
                <span className="tile__icon" aria-hidden="true">
                  <BagIcon size={30} />
                </span>
                <span className="tile__label">Ver productos</span>
              </button>
            </div>
            <div className="quiet-row">
              <button type="button" className="link-quiet" onClick={onFamily}>
                Familia
              </button>
              <button type="button" className="link-quiet" onClick={onHelp}>
                Ayuda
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

  if (chatAsk) {
    return (
      <>
        <div className="screen-body">
          <ViewTitle key="chat" docTitle="Escribirle a Javiera" className="q">
            ¿Quiere escribirle a Javiera?
          </ViewTitle>
          <p className="lead">{uiTexts.mic.writeNote}</p>
        </div>
        <div className="screen-actions">
          <button type="button" className="yes" onClick={onChat}>
            Sí, escribirle
          </button>
          <button type="button" className="no" onClick={() => setChatAsk(false)}>
            No, volver
          </button>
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
          <button type="button" className="link-quiet" onClick={() => setChatAsk(true)}>
            Escribirle a Javiera
          </button>
        </div>
      </div>
    </>
  );
}
