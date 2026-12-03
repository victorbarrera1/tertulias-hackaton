import { budgetText, comparedAmount, basisOf, shortDay, shortReason } from '../lib/compare.ts';
import { formatPrice } from '../lib/format.ts';
import { priceInWords } from '../lib/priceWords.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import type { CatalogProduct, RankedOffer } from '../types.ts';
import { ListenButton } from './ListenButton.tsx';
import { ViewTitle } from './ViewTitle.tsx';

interface OfferScreenProps {
  product: CatalogProduct;
  /** Hasta 3 opciones, la de menor precio primero. */
  offers: RankedOffer[];
  /** La opción que se muestra. Si no hay, la primera. */
  offerId: string | null;
  capturedAt: string;
  /** Presupuesto que dijo la persona, si dijo uno. */
  budget: number | null;
  onWant: (offerId: string) => void;
  onShow: (offerId: string) => void;
}

/**
 * Una opción por pantalla: la tienda, el precio grande y por qué mirarla.
 * La persona decide con dos botones grandes. No hay listas ni hay que deslizar.
 */
export function OfferScreen({ product, offers, offerId, capturedAt, budget, onWant, onShow }: OfferScreenProps) {
  const found = offers.findIndex((item) => item.id === offerId);
  const index = found >= 0 ? found : 0;
  const offer = offers[index];
  const next = offers[(index + 1) % offers.length];
  const basis = basisOf(offers);
  const reason = shortReason(offers, offer.id);
  const spoken = [
    `${product.name}. ${offer.storeName}, ${priceInWords(comparedAmount(offer, basis))}.`,
    offer.total !== null ? 'Es el total, con el despacho.' : 'Falta sumar el despacho, que calcula la tienda.',
    reason,
  ];
  useAutoSpeak(spoken, `offer-${offer.id}`);

  return (
    <>
      <div className="screen-body">
        <ViewTitle docTitle={product.name} className="q">
          ¿Le sirve esta?
        </ViewTitle>

        <section className="big-card" aria-label={`Opción ${index + 1} de ${offers.length}`}>
          <p className="big-card__what">{product.name}</p>
          <p className="big-card__store">{offer.storeName}</p>
          <p className="big-price">{formatPrice(comparedAmount(offer, basis))}</p>
          <p className="big-card__note">
            {offer.total !== null ? 'Total, con el despacho.' : 'Más el despacho.'}
            <span className="bar-hide"> Precio del {shortDay(capturedAt)}.</span>
          </p>
          <p className="chip">{reason}</p>
        </section>

        {budget !== null && <p className="elder-hint">{budgetText(offers, budget)}</p>}
      </div>

      <div className="screen-actions">
        <button type="button" className="yes" onClick={() => onWant(offer.id)}>
          La quiero
        </button>
        {offers.length > 1 && (
          <button type="button" className="no" onClick={() => onShow(next.id)}>
            Ver otra opción
          </button>
        )}
        <p className="elder-hint optional-xs">
          Opción {index + 1} de {offers.length}.{' '}
          <ListenButton id={`offer-${offer.id}`} texts={spoken} label="Escuchar" stopLabel="Detener" className="link-inline" />
        </p>
      </div>
    </>
  );
}
