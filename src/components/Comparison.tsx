import { storeNames, uiTexts } from '../data/index.ts';
import {
  basisOf,
  budgetText,
  cheapestIds,
  explain,
  formatDay,
  reviewedText,
  shippingText,
  spokenOptions,
} from '../lib/compare.ts';
import { formatPrice } from '../lib/format.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import type { CatalogProduct, RankedOffer } from '../types.ts';
import { ListenButton } from './ListenButton.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface ComparisonProps {
  product: CatalogProduct;
  /** Hasta 3 opciones, ordenadas por total o, si falta el despacho, por precio. */
  offers: RankedOffer[];
  capturedAt: string;
  /** Para qué comuna vale el despacho, si se anotó. */
  shippingNote?: string;
  /** Presupuesto que dijo la persona, si dijo uno. */
  budget: number | null;
  onChoose: (offerId: string) => void;
  onBack: () => void;
}

/** Comparación: como máximo 3 opciones, la de menor precio primero, con la frase que enseña. */
export function Comparison({ product, offers, capturedAt, shippingNote, budget, onChoose, onBack }: ComparisonProps) {
  const reason = explain(offers);
  const basis = basisOf(offers);
  const cheapest = cheapestIds(offers);
  const tie = cheapest.length > 1;
  const spoken = spokenOptions(product, offers);
  useAutoSpeak(spoken, 'compare');

  const what = basis === 'total' ? 'menor total' : 'menor precio';
  const count = offers.length === 1 ? 'Esta es la opción' : `Estas son las ${offers.length} opciones`;

  return (
    <>
      <ViewTitle docTitle={product.name}>
        <span aria-hidden="true">{product.icon} </span>
        {product.name}
      </ViewTitle>
      <p className="lead">
        {count} de {what} entre las tiendas revisadas ({storeNames()}) el {formatDay(capturedAt)}.
      </p>

      {budget !== null && <p className="notice">{budgetText(offers, budget)}</p>}

      <section className="card why" aria-labelledby="porque-titulo">
        <h2 id="porque-titulo">
          <span aria-hidden="true">💡 </span>
          {tie ? 'Hay un empate' : 'Por qué conviene la primera'}
        </h2>
        <p>{reason}</p>
        <ListenButton id="compare" texts={spoken} label="Escuchar las opciones" className="btn btn--secondary btn--wide" />
      </section>

      <ol className="offers" aria-label={`Opciones, de menor a mayor ${basis === 'total' ? 'total' : 'precio'}`}>
        {offers.map((offer, index) => {
          const best = cheapest.includes(offer.id);
          return (
            <li key={offer.id} className={best ? 'card offer offer--best' : 'card offer'}>
              <p className="offer__rank">
                {best ? `★ Opción ${index + 1}: ${what}${tie ? ' (empate)' : ''}` : `Opción ${index + 1}`}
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
                {offer.total !== null && (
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
          );
        })}
      </ol>

      <ul className="notes" role="list">
        <li>{uiTexts.compare.similar}</li>
        {basis === 'precio' && <li>{uiTexts.compare.shipping}</li>}
        {basis === 'total' && shippingNote && <li>{shippingNote}</li>}
        <li>{uiTexts.compare.notLive}</li>
      </ul>

      <button type="button" className="btn btn--secondary btn--wide" onClick={onBack} data-focus-fallback>
        Buscar otro producto
      </button>
    </>
  );
}
