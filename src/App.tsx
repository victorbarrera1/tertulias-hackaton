import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import { HelpDialog } from './components/HelpDialog.tsx';
import { Home } from './components/Home.tsx';
import { MicIcon } from './components/MicIcon.tsx';
import { OfferScreen } from './components/OfferScreen.tsx';
import { Privacy } from './components/Privacy.tsx';
import { PurchaseGuide } from './components/PurchaseGuide.tsx';
import { TestSheet, type TestStart } from './components/TestSheet.tsx';
import { TestStore, type TestStoreStep } from './components/TestStore.tsx';
import { VoiceBoundary } from './components/VoiceBoundary.tsx';
import { findProduct, products, snapshot, stores } from './data/index.ts';
import { durationText } from './lib/attempts.ts';
import { cheapestIds, rankOffers } from './lib/compare.ts';
import { guideContext, micMustBeOff, startGuide, toRecord, type GuideState, type PurchaseRecord } from './lib/guide.ts';
import { isCatalogQuestion, parseBudget, searchCatalog } from './lib/search.ts';
import { stopSpeaking } from './lib/speech.ts';
import { clearState, loadState, saveState } from './lib/storage.ts';
import { VoiceAutoContext } from './lib/useSpeech.ts';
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

const catalog = { products, stores, capturedAt: snapshot.capturedAt };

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
  const [guide, setGuide] = useState<GuideState | null>(initial.guide);
  const [purchases, setPurchases] = useState<PurchaseRecord[]>(initial.purchases);
  /** Artículo de la tienda de prueba. */
  const [practice, setPractice] = useState<{ item: string; price: number } | null>(null);
  const [storeStep, setStoreStep] = useState<TestStoreStep>('producto');
  const [micBlocked, setMicBlocked] = useState(false);
  /** La asistente llevó a la persona al pago: la conversación termina en unos segundos. */
  const [voiceEndsSoon, setVoiceEndsSoon] = useState(false);
  const [focusSearch, setFocusSearch] = useState(0);

  // Si había una compra guiada sin terminar, la página abre en la guía.
  const [screen, setScreen] = useState<Screen>(initial.guide && initial.guide.step !== 'fin' ? 'guia' : 'inicio');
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

  const go = (next: Screen) => {
    stopSpeaking();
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
    } else if (effect.kind === 'screen') {
      if (effect.screen === 'inicio') goHome();
      else go(effect.screen);
    }
  };

  // Un toque en el micrófono y la conversación empieza. El aviso sobre la voz está escrito junto
  // al botón, y el navegador pide su propio permiso para el micrófono.
  const askToTalk = () => {
    stopSpeaking();
    setMicBlocked(false);
    setVoice('voz');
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
    setAttempts([]);
    setPurchases([]);
    setGuide(null);
    setRun(null);
    setVoice(null);
  };

  // Lo que hay en pantalla, para que la asistente lo sepa. Sin datos personales.
  let voiceContext = '';
  if (shown === 'guia' && guide) voiceContext = guideContext(guide);
  else if (shown === 'tienda-prueba') voiceContext = `Tienda de prueba del equipo, paso: ${storeStep}. No es una tienda real y no se cobra dinero.`;

  // En el pago, el micrófono queda apagado: la persona escribe tarjeta, claves o códigos.
  const payingNow = (shown === 'guia' && guide !== null && micMustBeOff(guide.step)) || (shown === 'tienda-prueba' && storeStep === 'pago');
  const cover = shown === 'inicio' && !writing;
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
      <main id="contenido" tabIndex={-1} className={shown === 'prueba' ? 'screen screen--long' : cover ? 'screen screen--cover' : 'screen'}>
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

        {voice === null && shown !== 'inicio' && shown !== 'prueba' && (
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

        {shown === 'inicio' && !voiceFull && (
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
            onChat={() => {
              stopSpeaking();
              setVoice('texto');
            }}
            onHelp={openHelp}
            onPrivacy={() => go('privacidad')}
            onTeam={() => go('prueba')}
          />
        )}

        {shown === 'comparacion' && product && (
          <OfferScreen
            key={`${product.id}-${offerId ?? 'primera'}`}
            product={product}
            offers={offers}
            offerId={offerId}
            capturedAt={snapshot.capturedAt}
            budget={budget}
            onWant={(id) => openGuide(product, id)}
            onShow={setOfferId}
          />
        )}

        {shown === 'guia' && guide && (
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

        {shown === 'tienda-prueba' && practice && (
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

        {shown === 'privacidad' && <Privacy onClear={clearAll} onBack={goHome} />}

        {shown === 'prueba' && (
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
