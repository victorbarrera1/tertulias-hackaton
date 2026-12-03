import type { CatalogProduct, RankedOffer, Screen, StoreInfo } from '../types.ts';
import { basisOf, cheapestIds, costSummary, explain, formatDay, rankOffers, sameModel, SIMILAR_NOTE, spokenDomain, spokenSummary, TIP } from './compare.ts';
import type { GuideStep } from './guide.ts';
import { priceInWords } from './priceWords.ts';
import { isCatalogQuestion, searchCatalog } from './search.ts';
import { chainPayer, rejectionText } from './chainPay.ts';
import { FAMILY_SPOKEN, PAYMENT_WORDS, refusalSpoken, refusalText, TEST_NOTE } from './family.ts';
import { familyStore, type ChainPayer, type FamilyStore } from './familyStore.ts';

// Herramientas de la asistente de voz. Los nombres y los parámetros son los mismos que están
// configurados en el agente de ElevenLabs (docs/agente-elevenlabs.md).
//
// Cada herramienta responde solo con datos de la revisión guardada. Si no hay dato, lo dice:
// la asistente no puede inventar precios, tiendas ni descuentos.
// Pagar solo es posible con el permiso de compras de la familia: proposePurchase revisa las reglas
// y confirmPurchase solo acepta una propuesta vigente que las cumpla. La IA no puede saltarse una regla.
//
// Todo lo que responde una herramienta viaja al proveedor de voz. Por eso las respuestas no llevan
// nombres de personas: la familia es siempre «su familiar».

export interface Catalog {
  products: CatalogProduct[];
  stores: Record<string, StoreInfo>;
  capturedAt: string;
}

/** Lo que la página debe mostrar después de una herramienta. */
export type ToolEffect =
  | { kind: 'none' }
  | { kind: 'product'; productId: string }
  | { kind: 'offer'; productId: string; offerId: string }
  | { kind: 'guide'; productId: string; offerId: string; step?: GuideStep }
  | { kind: 'practice'; productId: string; offerId: string }
  | { kind: 'purchase'; quoteId: string }
  | { kind: 'order'; orderId: string }
  | { kind: 'screen'; screen: Screen };

export interface ToolOutcome {
  /** Respuesta para la asistente, en JSON. */
  result: string;
  effect: ToolEffect;
}

const NO_EFFECT: ToolEffect = { kind: 'none' };
const SCREENS: Screen[] = ['inicio', 'comparacion', 'privacidad', 'productos'];
const SHIPPING_UNKNOWN =
  'La tienda no lo publica: falta confirmarlo. En la compra de prueba se usa un despacho de prueba de tres mil novecientos noventa pesos, que no es la tarifa de la tienda.';

function reply(data: unknown, effect: ToolEffect = NO_EFFECT): ToolOutcome {
  return { result: JSON.stringify(data), effect };
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim().slice(0, 200) : '';
}

/** Nombre para decir en voz alta: «1,7 litros» se dice «1 coma 7 litros». */
export function spokenName(name: string): string {
  return name.replace(/(\d),(\d)/g, '$1 coma $2').replace(/[()]/g, '');
}

function availableNames(catalog: Catalog): string[] {
  return catalog.products.map((product) => spokenName(product.name));
}

/** Categorías con ofertas vigentes. La misma lista sirve a la voz y a la búsqueda escrita. */
export function listCatalog(catalog: Catalog): { productId: string; nombre: string }[] {
  return catalog.products
    .filter((product) => rankOffers(product, catalog.stores).length > 0)
    .map((product) => ({ productId: product.id, nombre: spokenName(product.name) }));
}

function findByOffer(catalog: Catalog, offerId: string): { product: CatalogProduct; offer: RankedOffer; option: number } | null {
  for (const product of catalog.products) {
    const ranked = rankOffers(product, catalog.stores);
    const index = ranked.findIndex((offer) => offer.id === offerId);
    if (index >= 0) return { product, offer: ranked[index], option: index + 1 };
  }
  return null;
}

function offerData(offer: RankedOffer, option: number) {
  return {
    offerId: offer.id,
    opcion: option,
    tienda: offer.storeName,
    modelo: offer.title,
    precio: offer.price,
    precioEnPalabras: priceInWords(offer.price),
    despacho: offer.shipping === null ? SHIPPING_UNKNOWN : offer.shipping === 0 ? 'Gratis' : priceInWords(offer.shipping),
    total: offer.total,
    totalEnPalabras: offer.total !== null ? priceInWords(offer.total) : 'No se conoce: falta confirmar el despacho.',
    revisadoEl: formatDay(offer.capturedAt),
  };
}

export function searchProductsTool(catalog: Catalog, params: Record<string, unknown>): ToolOutcome {
  const query = text(params.query);
  const found = searchCatalog(catalog.products, query).slice(0, 5);
  // «¿Qué tienen?»: la lista de categorías es una respuesta correcta, no una búsqueda fallida.
  // Sale de las ofertas vigentes: si el catálogo cambia, cambia la respuesta.
  if (found.length === 0 && (query === '' || isCatalogQuestion(query))) {
    return reply({
      encontrado: true,
      tipo: 'catalogo',
      categorias: listCatalog(catalog),
      tiendasRevisadas: Object.values(catalog.stores).map((store) => store.name),
      revisadoEl: formatDay(catalog.capturedAt),
      mensaje: 'Estas son todas las categorías que se pueden comparar. En pantalla está el menú de cuadros, uno por producto. Dígalas y pregunte cuál le interesa.',
    }, { kind: 'screen', screen: 'productos' });
  }
  if (found.length === 0) {
    return reply({
      encontrado: false,
      mensaje: 'No tenemos ese producto en la revisión. No invente un precio.',
      productosDisponibles: availableNames(catalog),
    });
  }
  return reply({
    encontrado: true,
    tipo: 'busqueda',
    productos: found.map((product) => ({ productId: product.id, nombre: spokenName(product.name) })),
  });
}

export function compareProductsTool(catalog: Catalog, params: Record<string, unknown>): ToolOutcome {
  const productId = text(params.productId);
  const product = catalog.products.find((item) => item.id === productId);
  if (!product) {
    return reply({ error: 'No existe ese productId. Use searchProducts primero.', productosDisponibles: availableNames(catalog) });
  }
  const offers = rankOffers(product, catalog.stores);
  if (offers.length === 0) return reply({ error: 'No tenemos precios de ese producto.' });
  return reply(
    {
      producto: spokenName(product.name),
      tiendasRevisadas: Object.values(catalog.stores).map((store) => store.name),
      revisadoEl: formatDay(catalog.capturedAt),
      ofertas: offers.map((offer, index) => offerData(offer, index + 1)),
      criterioDeOrden:
        basisOf(offers) === 'total'
          ? 'Total: precio más despacho.'
          : 'Precio publicado por cada tienda. Falta confirmar el despacho, así que no se puede asegurar el total ni que alcance con un presupuesto.',
      hayEmpate: cheapestIds(offers).length > 1,
      porQueConviene: explain(offers),
      mismoModelo: sameModel(offers),
      nota: `${sameModel(offers) ? 'Es el mismo modelo en las tiendas.' : SIMILAR_NOTE} Los precios son de una revisión guardada, no en vivo. Nunca diga «el mejor precio del mercado»: diga «el menor precio publicado entre las opciones que tengo».`,
    },
    { kind: 'product', productId: product.id },
  );
}

export function getProductDetailsTool(catalog: Catalog, params: Record<string, unknown>): ToolOutcome {
  const match = findByOffer(catalog, text(params.offerId));
  if (!match) return reply({ error: 'No existe ese offerId. Use compareProducts primero.' });
  return reply({
    producto: spokenName(match.product.name),
    ...offerData(match.offer, match.option),
    nota: 'No tenemos más detalles del producto que el modelo, la tienda, el precio y la fecha de la revisión.',
  });
}

export function getCostSummaryTool(catalog: Catalog, params: Record<string, unknown>): ToolOutcome {
  const match = findByOffer(catalog, text(params.offerId));
  if (!match) return reply({ error: 'No existe ese offerId. Use compareProducts primero.' });
  const summary = costSummary(match.product, match.offer);
  return reply(
    {
      producto: spokenName(summary.product),
      modelo: summary.title,
      tienda: summary.store,
      paginaDeLaTienda: summary.domain,
      paginaDeLaTiendaEnPalabras: spokenDomain(summary.domain),
      precioEnPalabras: priceInWords(summary.price),
      despacho: summary.shipping === null ? SHIPPING_UNKNOWN : summary.shipping === 0 ? 'Gratis' : priceInWords(summary.shipping),
      totalEnPalabras: summary.total !== null ? priceInWords(summary.total) : 'No se conoce: falta confirmar el despacho.',
      resumenParaLeer: spokenName(spokenSummary(summary)),
      consejo: TIP,
      siguiente: 'Si la persona la quiere, use proposePurchase con este offerId: así compra aquí mismo, con el permiso de su familia.',
    },
    { kind: 'offer', productId: match.product.id, offerId: match.offer.id },
  );
}

/** Pantallas que mandaban a la página de la tienda. Ya no se usan: la compra se hace aquí. */
const LEAVING_SCREENS = /^(tienda|guia|tienda-prueba|guia-(carro|despacho|pago|despues))$/;

export function navigateToTool(_catalog: Catalog, params: Record<string, unknown>): ToolOutcome {
  const requested = text(params.screen);
  if (LEAVING_SCREENS.test(requested)) {
    return reply({
      error: 'Esa pantalla ya no se usa: la persona nunca sale a la página de una tienda. Para comprar, use proposePurchase con el offerId.',
    });
  }
  const screen = requested as Screen;
  if (!SCREENS.includes(screen)) {
    return reply({ error: 'Pantalla desconocida.', pantallas: SCREENS });
  }
  return reply({ ok: true, pantalla: screen }, { kind: 'screen', screen });
}

export function proposePurchaseTool(catalog: Catalog, params: Record<string, unknown>, store: FamilyStore): ToolOutcome {
  const match = findByOffer(catalog, text(params.offerId));
  if (!match) return reply({ error: 'No existe ese offerId. Use compareProducts primero.' });
  const { plan } = store.getState();
  const result = store.propose(match.product, match.offer);
  if (!plan) {
    return reply({
      sePuedeComprar: false,
      motivo: refusalSpoken('sin-permiso', null, result.check),
      siguiente:
        'Esta persona todavía no tiene un permiso de compras de su familia. Dígale que su familia lo puede crear en la pantalla Familia. Nunca la mande a la página de una tienda.',
    });
  }
  const quote = result.quote!;
  const shippingWords = quote.serviceShipping
    ? `${priceInWords(quote.shipping)} de despacho de prueba, que no es la tarifa de la tienda`
    : `${priceInWords(quote.shipping)} de despacho`;
  const common = {
    quoteId: quote.id,
    producto: spokenName(quote.product),
    modelo: quote.title,
    tienda: quote.storeName,
    precioEnPalabras: priceInWords(quote.price),
    despachoEnPalabras: priceInWords(quote.shipping),
    despachoNota: quote.serviceShipping
      ? 'Despacho de prueba de esta demostración. No es la tarifa de la tienda: la tienda no publica la suya.'
      : 'Despacho publicado por la tienda.',
    totalEnPalabras: priceInWords(quote.total),
    pagaCon: `El permiso de compras de ${FAMILY_SPOKEN}.`,
    quedaEsteMesEnPalabras: priceInWords(result.check.available),
    aprobadaPorLaFamilia: result.approved,
    esPrueba: TEST_NOTE,
  };
  if (!result.ok) {
    const refusal = result.check.refusal!;
    const canAsk = refusal === 'tope' || refusal === 'presupuesto';
    return reply(
      {
        ...common,
        sePuedeComprar: false,
        motivo: refusalSpoken(refusal, plan, result.check, quote.storeName),
        siguiente: canAsk
          ? `No se puede comprar todavía. Diga el motivo en una frase, sin culpas. Ofrezca ver otra opción o pedirle permiso a ${FAMILY_SPOKEN}. Si la persona quiere pedir permiso, use askFamilyPermission con este quoteId. Nunca intente saltarse la regla.`
          : 'No se puede comprar. Diga el motivo en una frase, sin culpas, y ofrezca ver otra opción. Nunca intente saltarse la regla.',
      },
      { kind: 'purchase', quoteId: quote.id },
    );
  }
  return reply(
    {
      ...common,
      sePuedeComprar: true,
      resumenParaLeer: `${spokenName(quote.product)} en ${quote.storeName}. Precio ${priceInWords(quote.price)}, más ${shippingWords}. Total: ${priceInWords(quote.total)}. ${TEST_NOTE}${result.approved ? ` Su familiar aprobó esta compra.` : ''}`,
      siguiente:
        'Lea el resumen completo: producto, tienda, total y que es una compra de prueba. Después pregunte: «¿Lo compro?». Use confirmPurchase con este quoteId solo si la persona dice que sí de forma clara. Si duda o dice que no, no compre.',
      vigencia: 'La propuesta vale 5 minutos.',
    },
    { kind: 'purchase', quoteId: quote.id },
  );
}

/** Lo que Javiera recibe después de un «sí». Son las mismas palabras que muestra la pantalla. */
export async function confirmPurchaseTool(
  _catalog: Catalog,
  params: Record<string, unknown>,
  store: FamilyStore,
  payer: ChainPayer = chainPayer,
): Promise<ToolOutcome> {
  const result = await store.confirmAndPay(text(params.quoteId), payer);
  const { plan } = store.getState();
  if (!result.ok) {
    let motivo: string;
    if (result.error === 'regla') motivo = refusalSpoken(result.check.refusal!, plan, result.check);
    else if (result.error === 'no-existe') motivo = 'No existe esa propuesta. Use proposePurchase primero.';
    else if (result.error === 'usada')
      motivo = 'Esa propuesta ya se usó y no quedó ninguna operación. No la repita: si la persona todavía la quiere, use proposePurchase de nuevo.';
    else if (result.error === 'rechazado') motivo = rejectionText(result.reason, FAMILY_SPOKEN);
    else motivo = 'La propuesta venció: pasaron más de 5 minutos. Use proposePurchase de nuevo y vuelva a preguntar.';
    return reply({
      estado: result.error === 'rechazado' ? 'pago-rechazado' : 'no-se-hizo',
      motivo,
      paraDecir: motivo,
      nota: 'No se hizo ningún cargo. No diga que la compra está hecha.',
    });
  }
  const { order } = result;
  const paraDecir = PAYMENT_WORDS[order.payment];
  const estado = order.payment === 'confirmado' ? 'pago-de-prueba-registrado' : order.payment === 'sin-confirmar' ? 'pago-sin-confirmar' : 'simulacion';
  const siguiente =
    order.payment === 'sin-confirmar'
      ? 'Diga la frase de paraDecir tal cual. No llame confirmPurchase de nuevo: la referencia quedó guardada y la página consulta el estado sin cobrar otra vez. No diga que está comprado ni pagado.'
      : 'Diga la frase de paraDecir tal cual. No diga «comprado», «pagado» ni una fecha de entrega: esta demostración no envía un pedido a la tienda. Después dé un consejo corto.';
  return reply(
    {
      estado,
      paraDecir,
      referencia: order.id,
      referenciaParaDecir: order.id.replace('DC-', 'D C ').split('').join(' ').replace(/\s+/g, ' '),
      producto: spokenName(order.product),
      tienda: order.storeName,
      totalEnPalabras: priceInWords(order.total),
      yaExistia: result.repeated,
      familia: 'Su familiar ve esta operación en su pantalla de Familia.',
      nota: result.repeated
        ? 'Es la misma operación de antes: no se pagó de nuevo. No hable de blockchain ni de cripto con la persona.'
        : 'No hable de blockchain ni de cripto con la persona.',
      siguiente,
    },
    { kind: 'order', orderId: order.id },
  );
}

export function askFamilyPermissionTool(_catalog: Catalog, params: Record<string, unknown>, store: FamilyStore): ToolOutcome {
  const quote = store.getQuote(text(params.quoteId));
  const { plan } = store.getState();
  if (!quote || !plan) return reply({ ok: false, motivo: 'No existe esa propuesta. Use proposePurchase primero.' });
  const result = store.propose(
    { id: quote.productId, name: quote.product, icon: '', keywords: [], offers: [] },
    { id: quote.offerId, store: quote.store, title: quote.title, price: quote.price, shipping: quote.serviceShipping ? null : quote.shipping, url: '', capturedAt: '', storeName: quote.storeName, domain: '', total: quote.total, shippingKnown: !quote.serviceShipping },
  );
  if (result.ok) return reply({ ok: true, yaSePuede: true, quoteId: result.quote!.id, mensaje: 'Ya se puede comprar: lea el resumen y pregunte «¿Lo compro?».' }, { kind: 'purchase', quoteId: result.quote!.id });
  // En la pantalla de la familia el motivo lleva su nombre; a la voz no se le envía.
  const reason = refusalText(result.check.refusal!, plan, result.check, quote.storeName);
  const request = store.requestPermission(quote.id, reason);
  if (!request) return reply({ ok: false, motivo: 'No se pudo pedir permiso.' });
  return reply(
    {
      ok: true,
      pedido: 'enviado',
      mensaje: `La solicitud llegó a la pantalla de ${FAMILY_SPOKEN}. Cuando la apruebe, en la pantalla aparece «Sí, comprar».`,
      siguiente: `Dígale que ya le pidió permiso a ${FAMILY_SPOKEN} y que no tiene que hacer nada más por ahora. No compre hasta que la pantalla diga que la compra fue aprobada.`,
    },
    { kind: 'purchase', quoteId: quote.id },
  );
}

export const TOOL_NAMES = [
  'searchProducts',
  'compareProducts',
  'getProductDetails',
  'getCostSummary',
  'navigateTo',
  'proposePurchase',
  'confirmPurchase',
  'askFamilyPermission',
] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

/** Herramientas que responden al instante. confirmPurchase espera el pago: use runAnyTool. */
export type SyncToolName = Exclude<ToolName, 'confirmPurchase'>;

export function runTool(name: SyncToolName, catalog: Catalog, params: unknown, store: FamilyStore = familyStore): ToolOutcome {
  const safe = params && typeof params === 'object' ? (params as Record<string, unknown>) : {};
  switch (name) {
    case 'searchProducts':
      return searchProductsTool(catalog, safe);
    case 'compareProducts':
      return compareProductsTool(catalog, safe);
    case 'getProductDetails':
      return getProductDetailsTool(catalog, safe);
    case 'getCostSummary':
      return getCostSummaryTool(catalog, safe);
    case 'navigateTo':
      return navigateToTool(catalog, safe);
    case 'proposePurchase':
      return proposePurchaseTool(catalog, safe, store);
    case 'askFamilyPermission':
      return askFamilyPermissionTool(catalog, safe, store);
  }
}

/** Cualquier herramienta, también confirmPurchase, que espera el pago en la cadena. */
export async function runAnyTool(
  name: ToolName,
  catalog: Catalog,
  params: unknown,
  store: FamilyStore = familyStore,
  payer: ChainPayer = chainPayer,
): Promise<ToolOutcome> {
  if (name === 'confirmPurchase') {
    const safe = params && typeof params === 'object' ? (params as Record<string, unknown>) : {};
    return confirmPurchaseTool(catalog, safe, store, payer);
  }
  return runTool(name, catalog, params, store);
}
