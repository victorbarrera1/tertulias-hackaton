import { useState } from 'react';
import { uiTexts } from '../data/index.ts';
import { costSummary, isStoreUrl, shareLink, shippingText, spokenDomain, spokenSummary } from '../lib/compare.ts';
import { formatPrice } from '../lib/format.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import type { CatalogProduct, RankedOffer } from '../types.ts';
import { ListenButton } from './ListenButton.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface GoToStoreProps {
  product: CatalogProduct;
  offer: RankedOffer;
  /** La persona tocó «Ir a la tienda». */
  onLeave: () => void;
  /** La persona tocó «Enviar este resumen»: también sale de la página. */
  onShare: () => void;
  /** La persona pidió la guía para comprar. */
  onGuide: () => void;
  onBack: () => void;
  onHome: () => void;
}

/**
 * «Ir a la tienda»: resumen de costos, la dirección real de la tienda y el botón que la abre.
 * La persona decide y paga ella, en la tienda. Esta página no cobra ni pide datos.
 */
export function GoToStore({ product, offer, onLeave, onShare, onGuide, onBack, onHome }: GoToStoreProps) {
  const [left, setLeft] = useState(false);
  const summary = costSummary(product, offer);
  const safeUrl = isStoreUrl(offer.url, offer.domain);
  const spoken = [
    spokenSummary(summary),
    `Va a ir a ${spokenDomain(offer.domain)}.`,
    uiTexts.store.explain,
  ];
  useAutoSpeak(spoken, 'store');

  return (
    <>
      <ViewTitle docTitle="Resumen antes de ir a la tienda">Resumen antes de ir a la tienda</ViewTitle>

      <section className="card" aria-labelledby="resumen-titulo">
        <h2 id="resumen-titulo">{summary.store}</h2>
        <p className="offer__title">{summary.title}</p>
        <dl className="summary">
          <div className="summary__row">
            <dt>Precio</dt>
            <dd>
              <strong>{formatPrice(summary.price)}</strong>
            </dd>
          </div>
          <div className="summary__row">
            <dt>Despacho</dt>
            <dd>{shippingText(offer)}</dd>
          </div>
          <div className="summary__row summary__row--total">
            <dt>Total</dt>
            <dd>
              <strong>
                {summary.total !== null ? formatPrice(summary.total) : `${formatPrice(summary.price)} más el despacho`}
              </strong>
            </dd>
          </div>
        </dl>
        <p className="soft">Precio revisado {summary.reviewed}. Confírmelo en la tienda.</p>
        <ListenButton id="store" texts={spoken} label="Escuchar el resumen" className="btn btn--secondary btn--wide" />
      </section>

      <section className="card where" aria-labelledby="donde-titulo">
        <h2 id="donde-titulo">Va a ir a {offer.domain}</h2>
        <p>{uiTexts.store.explain}</p>
        <p>{uiTexts.store.newTab}</p>
        {safeUrl ? (
          <a
            className="btn btn--wide btn--big"
            href={offer.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              setLeft(true);
              onLeave();
            }}
          >
            Ir a la tienda: {offer.domain}
            <span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        ) : (
          <p className="notice">No tenemos un enlace confiable para esta tienda. Elija otra opción.</p>
        )}
      </section>

      {safeUrl && (
        <section className="card stack" aria-labelledby="guia-titulo">
          <h2 id="guia-titulo">¿Quiere ayuda para pagar?</h2>
          <p>Si nunca ha pagado por internet, le explicamos cada paso: el carro, el despacho y el pago.</p>
          <button type="button" className="btn btn--secondary btn--wide btn--big" onClick={onGuide}>
            Guíeme para comprar
          </button>
        </section>
      )}

      <div aria-live="polite">
        {left && (
          <div className="notice stack">
            <p>
              <strong>{uiTexts.store.left}</strong>
            </p>
            <p>{uiTexts.store.tip}</p>
          </div>
        )}
      </div>

      <section aria-labelledby="revisar-titulo" className="section">
        <h2 id="revisar-titulo">Antes de pagar, revise 3 cosas</h2>
        <ol className="checks">
          <li>
            {uiTexts.store.check1} Debe decir <strong>{offer.domain}</strong>.
          </li>
          <li>{uiTexts.store.check2}</li>
          <li>{uiTexts.store.check3}</li>
        </ol>
      </section>

      <div className="btn-stack">
        {safeUrl && (
          <a
            className="btn btn--secondary btn--wide"
            href={shareLink(summary, offer.url)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onShare}
          >
            Enviar este resumen a alguien de confianza
            <span className="sr-only"> (abre WhatsApp en una pestaña nueva)</span>
          </a>
        )}
        <button type="button" className="btn btn--secondary btn--wide" onClick={onBack} data-focus-fallback>
          Volver a las opciones
        </button>
        <button type="button" className="btn btn--secondary btn--wide" onClick={onHome}>
          Buscar otro producto
        </button>
      </div>
    </>
  );
}
