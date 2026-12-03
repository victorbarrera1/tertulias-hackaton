import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import { FamilyScreen } from './components/FamilyScreen.tsx';
import { HelpDialog } from './components/HelpDialog.tsx';
import { Home } from './components/Home.tsx';
import { MicIcon } from './components/MicIcon.tsx';
import { OfferScreen } from './components/OfferScreen.tsx';
import { Privacy } from './components/Privacy.tsx';
import { ProductTiles, shortName } from './components/ProductTiles.tsx';
import { PurchaseGuide } from './components/PurchaseGuide.tsx';
import { OrderDone, PurchaseScreen } from './components/PurchaseScreen.tsx';
import { TestSheet, type TestStart } from './components/TestSheet.tsx';
import { TestStore, type TestStoreStep } from './components/TestStore.tsx';
import { ViewTitle } from './components/ViewTitle.tsx';
import { VoiceBoundary } from './components/VoiceBoundary.tsx';
import { VoiceNotice } from './components/VoiceNotice.tsx';
import { findProduct, products, snapshot, stores } from './data/index.ts';
import { durationText } from './lib/attempts.ts';
import { chainPayer, forgetSession, rejectionText } from './lib/chainPay.ts';
import { examplePlan, PAYMENT_WORDS, refusalText } from './lib/family.ts';
import { familyStore, useFamily } from './lib/familyStore.ts';
import { cheapestIds, rankOffers } from './lib/compare.ts';
import { guideContext, micMustBeOff, startGuide, toRecord, type GuideState, type PurchaseRecord } from './lib/guide.ts';
import { isCatalogQuestion, parseBudget, searchCatalog } from './lib/search.ts';
import { stopSpeaking } from './lib/speech.ts';
import { clearState, loadState, saveState } from './lib/storage.ts';
import { VoiceAutoContext } from './lib/useSpeech.ts';
import { acceptVoiceConsent, forgetVoiceConsent, hasVoiceConsent } from './lib/voiceConsent.ts';
import type { ToolEffect } from './lib/voiceTools.ts';
import type { Attempt, CatalogProduct, Screen } from './types.ts';

// La asistente de voz se carga solo cuando la persona la pide.
const VoiceAssistant = lazy(() => import('./components/VoiceAssistant.tsx'));

/** «?equipo» muestra la entrada a la hoja de prueba. La portada de las personas no la trae. */
function teamEntryFromUrl(): boolean {
  try {
    return new URLSearchParams(window.location.search).has('equipo');
  } catch {
    return false;
  }
}

/** «?familia» abre la pantalla de la familia: es el enlace que se guarda quien pone las reglas. */
function familyEntryFromUrl(): boolean {
  try {
    return new URLSearchParams(window.location.search).has('familia');
  } catch {
    return false;
  }
}

const catalog = { products, stores, capturedAt: snapshot.capturedAt };

// «?demo» deja listo un permiso de compras de ejemplo (Rosa y su hija Camila), para probar la
// compra completa desde el enlace, sin configurar nada. Si ya hay un permiso, no lo toca.
// Sin nada guardado (primera visita), el permiso de ejemplo también queda listo: quien prueba la página
// compra de punta a punta sin configurar nada y sin salir nunca a la página de una tienda.
try {
  const askedDemo = new URLSearchParams(window.location.search).has('demo');
  if ((askedDemo && !familyStore.getState().plan) || !familyStore.hasSaved()) {
    familyStore.savePlan(examplePlan(Object.keys(stores)));
  }
} catch {
  // Sin URL ni almacenamiento: la app sigue sin el ejemplo.
}

/** Tiempo para que la asistente termine de decir la instrucción del pago antes de apagar el micrófono. */
const VOICE_END_DELAY_MS = 15_000;

/** ¿La compra guiada es de una de las opciones de menor precio? Con empate, todas cuentan. */
function guideIsCheapest(guide: GuideState): boolean {
  for (const product of products) {
    const ranked = rankOffers(product, stores);
    const match = ranked.find((item) => item.url === guide.url);
    if (match) return cheapestIds(ranked).includes(match.id);
  }
  return false;
}

/** ¿La oferta es una de las de menor precio de su producto? Con empate, todas cuentan. */
function offerIsCheapest(productId: string, offerId: string): boolean {
  const product = findProduct(productId);
  return product ? cheapestIds(rankOffers(product, stores)).includes(offerId) : false;
}

/** Intento de la prueba que está en curso. */
interface TestRun extends TestStart {
  startedAt: number;
  helpUsed: number;
  humanHelp: number;
}

export default function App() {
  // Lo guardado en este aparato se lee una sola vez, al abrir la app.
  const [initial] = useState(loadState);
  const [voiceAuto] = useState(initial.voiceAuto);
  const [attempts, setAttempts] = useState<Attempt[]>(initial.attempts);
  const [teamEntry] = useState(teamEntryFromUrl);

  /** Compra guiada en curso. Queda guardada en el aparato para retomarla al volver de la tienda. */
  const [guide, setGuide] = useState<GuideState | null>(null);
  const [purchases, setPurchases] = useState<PurchaseRecord[]>(initial.purchases);
  /** Artículo de la tienda de prueba. */
  const [practice, setPractice] = useState<{ item: string; price: number } | null>(null);
  const [storeStep, setStoreStep] = useState<TestStoreStep>('producto');
  const [micBlocked, setMicBlocked] = useState(false);
  /** La asistente llevó a la persona al pago: la conversación termina en unos segundos. */
  const [voiceEndsSoon, setVoiceEndsSoon] = useState(false);
  const [focusSearch, setFocusSearch] = useState(0);

  // La página abre siempre en la portada (o en la pantalla de la familia). Una guía guardada por la
  // versión anterior, que mandaba a la tienda, ya no se retoma.
  const [screen, setScreen] = useState<Screen>(() => (familyEntryFromUrl() ? 'familia' : 'inicio'));
  /** Compra en familia: la propuesta en pantalla y el último pedido. */
  const family = useFamily();
  const [quoteId, setQuoteId] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  /** Se está consultando un pago sin confirmar. */
  const [checking, setChecking] = useState(false);
  const [productId, setProductId] = useState<string | null>(null);
  /** La opción que se muestra. Si no hay, la primera. */
  const [offerId, setOfferId] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [matches, setMatches] = useState<CatalogProduct[]>([]);
  const [notFound, setNotFound] = useState<string | null>(null);
  const [showCatalog, setShowCatalog] = useState(false);
  /** Presupuesto de la última búsqueda. Se conserva al elegir un producto de la lista. */
  const [pendingBudget, setPendingBudget] = useState<number | null>(null);
  const [budget, setBudget] = useState<number | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  /** La persona está hablando o escribiendo con la agente. Vale solo hasta que termina. */
  const [voice, setVoice] = useState<null | 'voz' | 'texto'>(null);
  /** Aviso antes del primer uso de Javiera: quién procesa la voz o el mensaje. */
  const [notice, setNotice] = useState<null | 'voz' | 'texto'>(null);
  const [run, setRun] = useState<TestRun | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const runRef = useRef<TestRun | null>(null);
  runRef.current = run;
  /** Última guía abierta. Evita que otra herramienta de la asistente la tape en el mismo turno. */
  const guideOpened = useRef<{ offerId: string; at: number } | null>(null);

  useEffect(() => {
    saveState({ voiceAuto, attempts, guide, purchases });
  }, [voiceAuto, attempts, guide, purchases]);

  // La tecla Escape detiene la voz desde cualquier parte de la app.
  useEffect(() => {
    const stopOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stopSpeaking();
    };
    window.addEventListener('keydown', stopOnEscape, true);
    return () => window.removeEventListener('keydown', stopOnEscape, true);
  }, []);

  // En el pago el micrófono debe quedar apagado. Javiera alcanza a decir la instrucción
  // (que también está escrita en pantalla) y la conversación se cierra sola.
  useEffect(() => {
    if (!voiceEndsSoon) return;
    if (voice === null) {
      setVoiceEndsSoon(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setVoice(null);
      setVoiceEndsSoon(false);
    }, VOICE_END_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [voiceEndsSoon, voice]);

  // Al abrir la página (también después de recargarla), se consulta cada pago que quedó sin
  // confirmar. Consultar nunca paga de nuevo.
  useEffect(() => {
    for (const pending of familyStore.pendingOrders()) void familyStore.recheck(pending.id, chainPayer);
  }, []);

  // Reloj de la prueba. Solo informa: nunca corta ni apura a la persona.
  useEffect(() => {
    if (!run) return;
    const tick = () => setElapsed(Math.round((Date.now() - run.startedAt) / 1000));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [run]);

  const product = findProduct(productId);
  const offers = product ? rankOffers(product, stores) : [];

  // Si falta algún dato de una pantalla, se muestra la anterior que sí lo tiene.
  let shown: Screen = screen === 'tienda' ? 'comparacion' : screen;
  if (shown === 'comparacion' && (!product || offers.length === 0)) shown = 'inicio';
  if (shown === 'prueba' && !teamEntry) shown = 'inicio';
  if (shown === 'tienda-prueba' && !practice) shown = guide ? 'guia' : 'inicio';
  if (shown === 'guia' && !guide) shown = 'inicio';
  const quote = quoteId ? familyStore.getQuote(quoteId) : undefined;
  const order = orderId ? family.orders.find((item) => item.id === orderId) : undefined;
  if (shown === 'compra' && (!quote || !family.plan)) shown = product ? 'comparacion' : 'inicio';
  if (shown === 'pedido' && !order) shown = 'inicio';

  const go = (next: Screen) => {
    stopSpeaking();
    setNotice(null);
    setScreen(next);
  };

  const clearSearch = () => {
    setMatches([]);
    setNotFound(null);
    setShowCatalog(false);
  };

  const goHome = () => {
    clearSearch();
    setPendingBudget(null);
    setWriting(false);
    go('inicio');
  };

  const openProduct = (id: string, withBudget: number | null = null) => {
    setProductId(id);
    setOfferId(null);
    setBudget(withBudget);
    setPendingBudget(null);
    clearSearch();
    go('comparacion');
  };

  // Búsqueda escrita. Se hace en este aparato: no envía nada a ningún servicio.
  const search = (query: string) => {
    const text = query.trim();
    clearSearch();
    if (text === '') return;
    const found = searchCatalog(products, text);
    const money = parseBudget(text);
    if (found.length === 1) {
      openProduct(found[0].id, money);
    } else if (found.length > 1) {
      setPendingBudget(money);
      setMatches(found);
    } else if (isCatalogQuestion(text)) {
      // «¿Qué tienen?» es una pregunta válida: se muestra la lista.
      setShowCatalog(true);
    } else {
      // «No sé» antes que inventar: si no está en la revisión, se dice.
      setNotFound(text);
    }
  };

  const finishRun = (completed: boolean, choseCheapest: boolean) => {
    const current = runRef.current;
    if (!current) return;
    const record: Attempt = {
      person: current.person,
      attempt: current.attempt,
      ageRange: current.ageRange,
      mode: current.mode,
      seconds: Math.round((Date.now() - current.startedAt) / 1000),
      helpUsed: current.helpUsed,
      humanHelp: current.humanHelp,
      completed,
      choseCheapest,
    };
    setAttempts((list) => [...list, record]);
    setRun(null);
  };

  const openHelp = () => {
    stopSpeaking();
    setRun((current) => (current ? { ...current, helpUsed: current.helpUsed + 1 } : current));
    setHelpOpen(true);
  };

  const startRun = (start: TestStart) => {
    setRun({ ...start, startedAt: Date.now(), helpUsed: 0, humanHelp: 0 });
    setElapsed(0);
    setProductId(null);
    setOfferId(null);
    setVoice(null);
    setGuide(null);
    goHome();
  };

  // ----- Compra en familia -----
  /** La persona quiere una opción: se compra aquí mismo. Nunca se sale a la página de una tienda. */
  const want = (forProduct: CatalogProduct, wantedOfferId: string) => {
    // Si la familia borró el permiso, vuelve el de ejemplo: la demo siempre se puede completar.
    if (!familyStore.getState().plan) familyStore.savePlan(examplePlan(Object.keys(stores)));
    setPayError(null);
    const chosen = rankOffers(forProduct, stores).find((item) => item.id === wantedOfferId);
    if (!chosen) return;
    const result = familyStore.propose(forProduct, chosen);
    if (!result.quote) return;
    setProductId(forProduct.id);
    setOfferId(wantedOfferId);
    setQuoteId(result.quote.id);
    go('compra');
  };

  /**
   * «Sí, comprar» con el botón. Las mismas reglas que cuando lo pide Javiera. Si Javiera ya pidió
   * este mismo pago, el botón espera ese resultado: nunca se paga dos veces.
   */
  const buy = async () => {
    if (!quote || paying || payError) return;
    setPaying(true);
    setPayError(null);
    const result = await familyStore.confirmAndPay(quote.id, chainPayer);
    setPaying(false);
    if (result.ok) {
      finishRun(true, offerIsCheapest(quote.productId, quote.offerId));
      setOrderId(result.order.id);
      go('pedido');
    } else if (result.error === 'rechazado') {
      setPayError(rejectionText(result.reason, family.plan?.familyName ?? 'su familia'));
    } else if (result.error === 'vencida') {
      // La propuesta venció mientras la persona pensaba: se dice, y la persona pide otra si quiere.
      setPayError('Pasaron más de 5 minutos y la propuesta venció. No se cobró nada.');
    } else if (result.error === 'usada') {
      setPayError('Esa propuesta ya se usó. No se cobró nada de nuevo.');
    }
    // Si una regla cambió, la pantalla ya muestra el motivo y el botón para pedir permiso.
  };

  /** Consulta un pago sin confirmar. No paga de nuevo. */
  const recheck = async (id: string) => {
    if (checking) return;
    setChecking(true);
    const outcome = await familyStore.recheck(id, chainPayer);
    setChecking(false);
    if (outcome === 'no-pagado') {
      // El pago no se hizo: la operación se quitó y no se cobró nada.
      setOrderId(null);
      setPayError('El pago de prueba no se hizo. No se cobró nada.');
      go(quote ? 'compra' : 'inicio');
    }
  };

  /** «Pedirle permiso»: la solicitud llega a la pantalla de la familia, en la misma app. */
  const askFamily = () => {
    if (!quote || !family.plan) return;
    const check = familyStore.propose(
      { id: quote.productId, name: quote.product, icon: '', keywords: [], offers: [] },
      { ...quote, id: quote.offerId, shipping: quote.serviceShipping ? null : quote.shipping, url: '', capturedAt: '', domain: '', shippingKnown: !quote.serviceShipping },
    ).check;
    const reason = check.refusal ? refusalText(check.refusal, family.plan, check, quote.storeName) : '';
    familyStore.requestPermission(quote.id, reason);
  };

  // ----- Guía para comprar -----
  const openGuide = (forProduct: CatalogProduct, offerIdToGuide: string, step?: GuideState['step']) => {
    const chosen = rankOffers(forProduct, stores).find((item) => item.id === offerIdToGuide);
    if (!chosen) return;
    guideOpened.current = { offerId: offerIdToGuide, at: Date.now() };
    const fresh = startGuide(forProduct, chosen);
    // Si la guía de esta misma compra ya estaba abierta, se conserva lo anotado.
    const base = guide && guide.url === fresh.url ? guide : fresh;
    setGuide({ ...base, step: step ?? base.step });
    go('guia');
  };

  const openPractice = (item: string, price: number) => {
    setPractice({ item, price });
    setStoreStep('producto');
    go('tienda-prueba');
  };

  const record = (entry: PurchaseRecord) => setPurchases((list) => [...list, entry]);

  const closeGuide = () => {
    // Si la persona salió a la tienda y no informó nada, igual queda anotado el clic.
    if (guide && guide.declared === null && guide.clickedOut) record(toRecord(guide));
    setGuide(null);
    goHome();
  };

  // La página muestra lo mismo que dice la asistente.
  const applyEffect = (effect: ToolEffect) => {
    if (effect.kind === 'product') {
      openProduct(effect.productId);
    } else if (effect.kind === 'offer') {
      // Si la asistente acaba de abrir la guía de esta misma oferta, la opción no la tapa.
      const opened = guideOpened.current;
      if (opened && opened.offerId === effect.offerId && Date.now() - opened.at < 20_000) return;
      setProductId(effect.productId);
      setOfferId(effect.offerId);
      clearSearch();
      go('comparacion');
    } else if (effect.kind === 'guide' || effect.kind === 'practice') {
      const target = findProduct(effect.productId);
      const chosen = target ? rankOffers(target, stores).find((item) => item.id === effect.offerId) : undefined;
      if (!target || !chosen) return;
      setProductId(effect.productId);
      setOfferId(effect.offerId);
      if (effect.kind === 'guide') {
        openGuide(target, effect.offerId, effect.step);
        // En el pago, Javiera alcanza a decir la instrucción y la conversación termina sola.
        if (effect.step && micMustBeOff(effect.step)) setVoiceEndsSoon(true);
      } else {
        openPractice(target.name, chosen.price);
      }
    } else if (effect.kind === 'purchase') {
      const proposed = familyStore.getQuote(effect.quoteId);
      if (!proposed) return;
      setProductId(proposed.productId);
      setOfferId(proposed.offerId);
      setQuoteId(effect.quoteId);
      clearSearch();
      go('compra');
    } else if (effect.kind === 'order') {
      // La compra la hizo Javiera después del «sí»: cuenta como recorrido completo en la prueba.
      if (quote) finishRun(true, offerIsCheapest(quote.productId, quote.offerId));
      setOrderId(effect.orderId);
      go('pedido');
    } else if (effect.kind === 'screen') {
      if (effect.screen === 'inicio') goHome();
      else go(effect.screen);
    }
  };

  // Primer toque: la página avisa quién procesa la voz, para qué y cuánto se guarda. Después de que
  // la persona acepta, el navegador pide su propio permiso para el micrófono. Antes de aceptar, el
  // código de la asistente ni siquiera se carga.
  const startVoice = (mode: 'voz' | 'texto') => {
    stopSpeaking();
    setMicBlocked(false);
    if (hasVoiceConsent()) {
      setNotice(null);
      setVoice(mode);
    } else {
      setNotice(mode);
    }
  };
  const askToTalk = () => startVoice('voz');
  const acceptNotice = () => {
    if (!notice) return;
    acceptVoiceConsent();
    setVoice(notice);
    setNotice(null);
  };

  /** Buscar escribiendo, sin Javiera. Funciona siempre, también si la voz falla. */
  const writeLocally = () => {
    setVoice(null);
    clearSearch();
    setWriting(true);
    setFocusSearch((value) => value + 1);
    go('inicio');
  };

  const clearAll = () => {
    clearState();
    familyStore.clear();
    forgetSession();
    forgetVoiceConsent();
    setAttempts([]);
    setPurchases([]);
    setGuide(null);
    setRun(null);
    setVoice(null);
  };

  // Lo que hay en pantalla, para que la asistente lo sepa. Sin datos personales.
  let voiceContext = '';
  if (shown === 'guia' && guide) voiceContext = guideContext(guide);
  else if (shown === 'productos')
    voiceContext = `En pantalla: el menú de productos, un cuadro por producto: ${products.map((item) => shortName(item.name)).join(', ')}. La persona puede tocar uno o decirlo.`;
  else if (shown === 'comparacion' && product)
    voiceContext = `En pantalla: una opción de ${product.name} (productId ${product.id}), offerId ${offerId ?? offers[0]?.id ?? ''}. Botones: La quiero y Ver otra opción.`;
  else if (shown === 'compra' && quote) {
    // Lo que viaja al proveedor de voz no lleva nombres: la familia es «su familiar».
    const asked = familyStore.requestFor(quote.offerId, quote.total);
    const status =
      asked?.status === 'aprobada'
        ? 'Su familiar aprobó esta compra: use proposePurchase de nuevo, lea el resumen y pregunte «¿Lo compro?».'
        : asked?.status === 'pendiente'
          ? 'Se pidió permiso a su familiar; todavía no responde.'
          : asked?.status === 'rechazada'
            ? 'Su familiar no aprobó esta compra.'
            : '';
    voiceContext = `En pantalla: ${quote.product} en ${quote.storeName}, total ${quote.total} pesos, compra de prueba. quoteId: ${quote.id}. ${status}`.trim();
  }
  else if (shown === 'pedido' && order)
    voiceContext = `En pantalla: ${PAYMENT_WORDS[order.payment]} Referencia ${order.id}: ${order.product} en ${order.storeName}. No llame confirmPurchase de nuevo. No diga «comprado», «pagado» ni una fecha de entrega.`;
  else if (shown === 'tienda-prueba') voiceContext = `Tienda de prueba del equipo, paso: ${storeStep}. No es una tienda real y no se cobra dinero.`;

  // En el pago, el micrófono queda apagado: la persona escribe tarjeta, claves o códigos.
  const payingNow = (shown === 'guia' && guide !== null && micMustBeOff(guide.step)) || (shown === 'tienda-prueba' && storeStep === 'pago');
  /** El aviso de Javiera ocupa toda la pantalla: una sola cosa a la vez. */
  const noticeOpen = notice !== null && voice === null;
  const cover = shown === 'inicio' && !writing && !noticeOpen;
  /** Con la agente activa en el inicio, la conversación ocupa toda la pantalla. */
  const voiceFull = voice !== null && shown === 'inicio';

  return (
    // Con la asistente activa, la página no lee sola: hablarían dos voces a la vez.
    <VoiceAutoContext.Provider value={voiceAuto && voice === null}>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>

      {run && (
        <div className="strip" role="region" aria-label="Prueba en curso">
          <p className="strip__text">
            Prueba: persona {run.person}, intento {run.attempt} · {durationText(elapsed)} · {run.humanHelp}{' '}
            {run.humanHelp === 1 ? 'ayuda' : 'ayudas'}
          </p>
          <div className="strip__actions">
            <button
              type="button"
              className="btn strip__help"
              onClick={() => setRun((current) => (current ? { ...current, humanHelp: current.humanHelp + 1 } : current))}
            >
              Anotar ayuda
            </button>
            <button
              type="button"
              className="btn strip__help"
              onClick={() => {
                finishRun(false, false);
                go('prueba');
              }}
            >
              Terminar
            </button>
          </div>
        </div>
      )}

      {/* Cada pantalla cabe entera, sin deslizar. La hoja del equipo es la única excepción. */}
      <main
        id="contenido"
        tabIndex={-1}
        className={shown === 'prueba' || shown === 'familia' ? 'screen screen--long' : cover ? 'screen screen--cover' : 'screen'}
      >
        {voice !== null && (
          <VoiceBoundary onClose={() => setVoice(null)}>
            <Suspense
              fallback={
                <p className="chip chip--warn" role="status">
                  Cargando a Javiera… El micrófono está apagado.
                </p>
              }
            >
              <VoiceAssistant
                key={voice}
                catalog={catalog}
                textOnly={voice === 'texto'}
                onEffect={applyEffect}
                context={voiceContext}
                compact={!voiceFull}
                onMicBlocked={() => {
                  setVoice(null);
                  setMicBlocked(true);
                  clearSearch();
                  setWriting(true);
                  setFocusSearch((value) => value + 1);
                  go('inicio');
                }}
                onSearchLocal={writeLocally}
                onClose={() => setVoice(null)}
              />
            </Suspense>
          </VoiceBoundary>
        )}

        {noticeOpen && notice !== null && <VoiceNotice mode={notice} onAccept={acceptNotice} onLocal={writeLocally} onBack={goHome} />}

        {voice === null && !noticeOpen && shown !== 'inicio' && shown !== 'prueba' && shown !== 'familia' && (
          <div className="screen-top">
            <button type="button" className="quiet-btn" onClick={goHome}>
              Inicio
            </button>
            <div className="screen-top__right">
              {!payingNow && (
                <button type="button" className="quiet-btn quiet-btn--mic" onClick={askToTalk} aria-label="Hablar con Javiera">
                  <MicIcon size={28} />
                </button>
              )}
              <button type="button" className="quiet-btn" onClick={openHelp}>
                Ayuda
              </button>
            </div>
          </div>
        )}

        {!noticeOpen && shown === 'inicio' && !voiceFull && (
          <Home
            products={products}
            matches={matches}
            notFound={notFound}
            showCatalog={showCatalog}
            writing={writing}
            micBlocked={micBlocked}
            focusSearch={focusSearch}
            teamEntry={teamEntry}
            onTalk={askToTalk}
            onWrite={() => setWriting(true)}
            onCover={goHome}
            onSearch={search}
            onShowCatalog={() => {
              clearSearch();
              setShowCatalog(true);
            }}
            onHideCatalog={clearSearch}
            onPick={(id) => openProduct(id, pendingBudget)}
            onChat={() => startVoice('texto')}
            onHelp={openHelp}
            onPrivacy={() => go('privacidad')}
            onTeam={() => go('prueba')}
            onProducts={() => go('productos')}
          />
        )}

        {!noticeOpen && shown === 'comparacion' && product && (
          <OfferScreen
            key={`${product.id}-${offerId ?? 'primera'}`}
            product={product}
            offers={offers}
            offerId={offerId}
            capturedAt={snapshot.capturedAt}
            budget={budget}
            onWant={(id) => want(product, id)}
            onShow={setOfferId}
          />
        )}

        {!noticeOpen && shown === 'guia' && guide && (
          <PurchaseGuide
            key={guide.step}
            guide={guide}
            onStep={(step) => {
              // En el pago, la conversación termina y el micrófono queda apagado.
              if (micMustBeOff(step)) setVoice(null);
              setVoiceEndsSoon(false);
              setGuide({ ...guide, step });
            }}
            onLeave={() => {
              // Con empate, cualquiera de las opciones empatadas es «la de menor precio».
              finishRun(true, guideIsCheapest(guide));
              // Al salir a la tienda, la conversación termina. Al volver, se pregunta dónde quedó.
              setVoice(null);
              setGuide({ ...guide, clickedOut: true, step: guide.step === 'antes' ? 'volver' : guide.step });
            }}
            onDeclare={(declared) => {
              const updated = { ...guide, declared, step: 'fin' as const };
              setGuide(updated);
              record(toRecord(updated));
            }}
            onPractice={() => openPractice(guide.product, guide.price)}
            onCompare={() => {
              setGuide(null);
              go('comparacion');
            }}
            onFinish={closeGuide}
          />
        )}

        {!noticeOpen && shown === 'tienda-prueba' && practice && (
          <TestStore
            item={practice.item}
            price={practice.price}
            budget={budget}
            onStepChange={(step) => {
              setStoreStep(step);
              if (step === 'pago') setVoice(null);
            }}
            onResult={(outcome) =>
              record({
                product: practice.item,
                store: 'Tienda de prueba',
                test: true,
                clickedOut: false,
                declared: null,
                confirmedByStore: outcome === 'aprobado',
              })
            }
            onCancel={() => {
              setPractice(null);
              go(guide ? 'guia' : 'inicio');
            }}
            onFinish={() => {
              setPractice(null);
              go(guide ? 'guia' : 'inicio');
            }}
          />
        )}

        {!noticeOpen && shown === 'productos' && (
          <>
            <div className="screen-body">
              <ViewTitle docTitle="Productos" className="q">
                ¿Qué necesita?
              </ViewTitle>
              <ProductTiles products={products} onPick={(id) => openProduct(id)} onTalk={voice === null ? askToTalk : undefined} />
            </div>
          </>
        )}

        {!noticeOpen && shown === 'compra' && quote && family.plan && (
          <PurchaseScreen
            quote={quote}
            plan={family.plan}
            orders={family.orders}
            requests={family.requests}
            paying={paying || familyStore.isPaying(quote.id)}
            payError={payError}
            onBuy={() => void buy()}
            onRetry={() => {
              const target = findProduct(quote.productId);
              if (target) want(target, quote.offerId);
            }}
            onAsk={askFamily}
            onOther={() => {
              if (paying || familyStore.isPaying(quote.id)) return;
              setPayError(null);
              setQuoteId(null);
              go('comparacion');
            }}
          />
        )}

        {!noticeOpen && shown === 'pedido' && order && (
          <OrderDone order={order} plan={family.plan} checking={checking} onRecheck={() => void recheck(order.id)} onHome={goHome} />
        )}

        {!noticeOpen && shown === 'familia' && (
          <FamilyScreen
            plan={family.plan}
            orders={family.orders}
            requests={family.requests}
            stores={stores}
            onSave={(plan) => familyStore.savePlan(plan)}
            onPause={(paused) => familyStore.setPaused(paused)}
            onClear={() => familyStore.clear()}
            onAnswer={(id, approve) => familyStore.answerRequest(id, approve)}
            onRecheck={(id) => void recheck(id)}
            onOpenPerson={goHome}
          />
        )}

        {!noticeOpen && shown === 'privacidad' && <Privacy onClear={clearAll} onBack={goHome} />}

        {!noticeOpen && shown === 'prueba' && (
          <TestSheet
            attempts={attempts}
            purchases={purchases}
            onStart={startRun}
            onClear={() => setConfirmClear(true)}
            onBack={goHome}
          />
        )}
      </main>

      {helpOpen && <HelpDialog screen={shown} onClose={() => setHelpOpen(false)} />}

      {confirmClear && (
        <ConfirmDialog
          title="¿Borrar todos los intentos?"
          stayLabel="No, dejarlos"
          goLabel="Sí, borrar"
          onStay={() => setConfirmClear(false)}
          onGo={() => {
            setConfirmClear(false);
            setAttempts([]);
          }}
        >
          <p>Se borran los intentos anotados en este aparato. No se pueden recuperar.</p>
        </ConfirmDialog>
      )}
    </VoiceAutoContext.Provider>
  );
}
