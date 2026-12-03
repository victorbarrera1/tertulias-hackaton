import { storeNames, uiTexts } from '../data/index.ts';
import { allShippingKnown, explain, formatDay, reviewedText, shippingText, spokenOptions } from '../lib/compare.ts';
import { formatPrice } from '../lib/format.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import type { CatalogProduct, RankedOffer } from '../types.ts';
import { ListenButton } from './ListenButton.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface ComparisonProps {
  product: CatalogProduct;
  /** Hasta 3 opciones, la de menor total primero. */
  offers: RankedOffer[];
  capturedAt: string;
  /** Para qué comuna vale el despacho, si se anotó. */
  shippingNote?: string;
  /** Presupuesto que dijo la persona, si dijo uno. */
  budget: number | null;
  onChoose: (offerId: string) => void;
  onBack: () => void;
}

/** Comparación: como máximo 3 opciones, la más conveniente primero, con la frase que enseña. */
export function Comparison({ product, offers, capturedAt, shippingNote, budget, onChoose, onBack }: ComparisonProps) {
  const reason = explain(offers);
  const totalsKnown = allShippingKnown(offers);
  const spoken = spokenOptions(product, offers);
  useAutoSpeak(spoken, 'compare');

  const withinBudget = budget !== null && offers.some((offer) => offer.total <= budget);
  const count = offers.length === 1 ? 'Esta es la opción' : `Estas son las ${offers.length} opciones`;

  return (
    <>
      <ViewTitle docTitle={product.name}>
        <span aria-hidden="true">{product.icon} </span>
        {product.name}
      </ViewTitle>
      <p className="lead">
        {count} de menor precio entre las tiendas revisadas ({storeNames()}) el {formatDay(capturedAt)}.
      </p>

      {budget !== null && (
        <p className="notice">
          {withinBudget
            ? `Usted dijo ${formatPrice(budget)}. Hay opciones dentro de ese monto.`
            : `Usted dijo ${formatPrice(budget)}. No tenemos opciones dentro de ese monto. Estas son las más baratas que revisamos.`}
        </p>
      )}

      <section className="card why" aria-labelledby="porque-titulo">
        <h2 id="porque-titulo">
          <span aria-hidden="true">💡 </span>Por qué conviene la primera
        </h2>
        <p>{reason}</p>
        <ListenButton id="compare" texts={spoken} label="Escuchar las opciones" className="btn btn--secondary btn--wide" />
      </section>

      <ol className="offers" aria-label="Opciones, de menor a mayor precio">
        {offers.map((offer, index) => (
          <li key={offer.id} className={index === 0 ? 'card offer offer--best' : 'card offer'}>
            <p className="offer__rank">
              {index === 0 ? '★ Opción 1: la de menor precio' : `Opción ${index + 1}`}
            </p>
            <h2 className="offer__store">{offer.storeName}</h2>
            <p className="offer__title">{offer.title}</p>
            <dl className="summary">
              <div className="summary__row">
                <dt>Precio</dt>
                <dd>
                  <strong>{formatPrice(offer.price)}</strong>
                </dd>
              </div>
              <div className="summary__row">
                <dt>Despacho</dt>
                <dd>{shippingText(offer)}</dd>
              </div>
              {offer.shippingKnown && (
                <div className="summary__row summary__row--total">
                  <dt>Total</dt>
                  <dd>
                    <strong>{formatPrice(offer.total)}</strong>
                  </dd>
                </div>
              )}
            </dl>
            <p className="soft">Precio revisado {reviewedText(offer.capturedAt)}.</p>
            <button type="button" className="btn btn--wide" onClick={() => onChoose(offer.id)}>
              Elegir esta opción<span className="sr-only">: {offer.storeName}</span>
            </button>
          </li>
        ))}
      </ol>

      <ul className="notes" role="list">
        <li>{uiTexts.compare.similar}</li>
        {!totalsKnown && <li>{uiTexts.compare.shipping}</li>}
        {totalsKnown && shippingNote && <li>{shippingNote}</li>}
        <li>{uiTexts.compare.notLive}</li>
      </ul>

      <button type="button" className="btn btn--secondary btn--wide" onClick={onBack} data-focus-fallback>
        Buscar otro producto
      </button>
    </>
  );
}
