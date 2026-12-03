import { useState } from 'react';
import { budgetText, comparedAmount, basisOf, reviewedText, sameModel, shortDay, shortReason, SIMILAR_NOTE } from '../lib/compare.ts';
import { SERVICE_SHIPPING } from '../lib/family.ts';
import { formatPrice } from '../lib/format.ts';
import { priceInWords } from '../lib/priceWords.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import type { CatalogProduct, RankedOffer } from '../types.ts';
import { Dialog } from './Dialog.tsx';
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
  const same = sameModel(offers);
  const [details, setDetails] = useState(false);
  const spoken = [
    `${product.name}. ${offer.storeName}, ${priceInWords(comparedAmount(offer, basis))}.`,
    offer.total !== null ? 'Es el total, con el despacho.' : 'Falta confirmar el despacho: la tienda no lo publica.',
    reason,
    same ? '' : SIMILAR_NOTE,
  ].filter((line) => line !== '');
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
            {offer.total !== null ? 'Total, con el despacho.' : 'Falta el despacho.'}
            <span className="optional"> Precio del {shortDay(capturedAt)}.</span>{' '}
            <button type="button" className="link-inline link-inline--tight" onClick={() => setDetails(true)}>
              Ver detalle<span className="sr-only"> de este precio</span>
            </button>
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

      {details && (
        <Dialog labelledBy="detalle-titulo" onEscape={() => setDetails(false)}>
          <h2 id="detalle-titulo" tabIndex={-1} data-autofocus>
            De dónde sale este precio
          </h2>
          {/* Modelo, vendedor, enlace, precio, condiciones y fecha de captura. */}
          <dl className="details">
            <div>
              <dt>Modelo</dt>
              <dd>{offer.title}</dd>
            </div>
            <div>
              <dt>Publicado en</dt>
              <dd>
                {offer.storeName} ({offer.domain}).{' '}
                {offer.seller
                  ? `Vendedor publicado: ${offer.seller}.`
                  : 'La revisión no trae el nombre del vendedor: puede ser la tienda u otro comercio dentro de su sitio.'}
              </dd>
            </div>
            <div>
              <dt>Dirección de la página</dt>
              {/* Se muestra como texto: para la compra de prueba no hace falta salir de aquí. */}
              <dd className="details__url">{offer.url}</dd>
            </div>
            <div>
              <dt>Precio</dt>
              <dd>{formatPrice(offer.price)}</dd>
            </div>
            <div>
              <dt>Condiciones</dt>
              <dd>
                Precio para cualquier medio de pago, sin la tarjeta de la tienda.{' '}
                {offer.shipping === null
                  ? `La tienda no publica el despacho. La compra de prueba usa un despacho de prueba de ${formatPrice(SERVICE_SHIPPING)}, que no es la tarifa de la tienda.`
                  : `Despacho publicado por la tienda: ${offer.shipping === 0 ? 'gratis' : formatPrice(offer.shipping)}.`}
              </dd>
            </div>
            <div>
              <dt>Fecha de la revisión</dt>
              <dd>Revisado {reviewedText(offer.capturedAt)}. No es un precio en vivo: puede haber cambiado.</dd>
            </div>
            <div>
              <dt>Comparación</dt>
              <dd>{same ? 'Es el mismo modelo en las tiendas revisadas.' : SIMILAR_NOTE} Es el menor precio publicado entre estas opciones, no el del mercado.</dd>
            </div>
          </dl>
          <div className="btn-stack">
            <button type="button" className="btn btn--wide" onClick={() => setDetails(false)}>
              Entendido, volver
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
