import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Comparison } from './components/Comparison.tsx';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import { GoToStore } from './components/GoToStore.tsx';
import { HelpDialog } from './components/HelpDialog.tsx';
import { Home } from './components/Home.tsx';
import { MicConsent } from './components/MicConsent.tsx';
import { Privacy } from './components/Privacy.tsx';
import { TestSheet, type TestStart } from './components/TestSheet.tsx';
import { VoiceBoundary } from './components/VoiceBoundary.tsx';
import { APP_NAME, findProduct, products, snapshot, stores, uiTexts } from './data/index.ts';
import { durationText } from './lib/attempts.ts';
import { cheapestIds, rankOffers } from './lib/compare.ts';
import { isCatalogQuestion, parseBudget, searchCatalog } from './lib/search.ts';
import { stopSpeaking } from './lib/speech.ts';
import { clearState, loadState, saveState } from './lib/storage.ts';
import { VoiceAutoContext } from './lib/useSpeech.ts';
import type { ToolEffect } from './lib/voiceTools.ts';
import type { Attempt, CatalogProduct, Screen } from './types.ts';

// La asistente de voz se carga solo cuando la persona acepta usarla.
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

  const [screen, setScreen] = useState<Screen>('inicio');
  const [productId, setProductId] = useState<string | null>(null);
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
  const [micConsent, setMicConsent] = useState(false);
  /** La persona aceptó hablar o escribir con la asistente. Vale solo hasta que termina. */
  const [voice, setVoice] = useState<null | 'voz' | 'texto'>(null);
  const [run, setRun] = useState<TestRun | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const runRef = useRef<TestRun | null>(null);
  runRef.current = run;

  useEffect(() => {
    saveState({ voiceAuto, attempts });
  }, [voiceAuto, attempts]);

  // La tecla Escape detiene la voz desde cualquier parte de la app.
  useEffect(() => {
    const stopOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stopSpeaking();
    };
    window.addEventListener('keydown', stopOnEscape, true);
    return () => window.removeEventListener('keydown', stopOnEscape, true);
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
  const offer = offers.find((item) => item.id === offerId);

  // Si falta el producto o la oferta, se muestra la pantalla anterior que sí tiene datos.
  let shown: Screen = screen;
  if (shown === 'tienda' && !offer) shown = 'comparacion';
  if (shown === 'comparacion' && (!product || offers.length === 0)) shown = 'inicio';
  if (shown === 'prueba' && !teamEntry) shown = 'inicio';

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

  const chooseOffer = (id: string) => {
    setOfferId(id);
    go('tienda');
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
    setWriting(false);
    setVoice(null);
    goHome();
  };

  // La página muestra lo mismo que dice la asistente.
  const applyEffect = (effect: ToolEffect) => {
    if (effect.kind === 'product') {
      openProduct(effect.productId);
    } else if (effect.kind === 'offer') {
      setProductId(effect.productId);
      setOfferId(effect.offerId);
      clearSearch();
      go('tienda');
    } else if (effect.kind === 'screen') {
      if (effect.screen === 'inicio') goHome();
      else go(effect.screen);
    }
  };

  const askToTalk = () => {
    stopSpeaking();
    setMicConsent(true);
  };

  /** Buscar escribiendo, sin Javiera. Funciona siempre, también si la voz falla. */
  const writeLocally = () => {
    setVoice(null);
    setWriting(true);
    go('inicio');
  };

  const clearAll = () => {
    clearState();
    setAttempts([]);
    setRun(null);
    setVoice(null);
  };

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

      {shown !== 'inicio' && (
        <header className="store-header">
          <p className="store-logo">{APP_NAME}</p>
          <div className="topbar__actions">
            <button type="button" className="btn btn--on-dark" onClick={goHome}>
              Inicio
            </button>
          </div>
        </header>
      )}

      <main id="contenido" tabIndex={-1} className="page stack">
        {voice !== null && (
          <VoiceBoundary onClose={() => setVoice(null)}>
            <Suspense
              fallback={
                <p className="mic-state mic-state--off" role="status">
                  <span aria-hidden="true">⏳</span>
                  Cargando a Javiera… El micrófono está apagado.
                </p>
              }
            >
              <VoiceAssistant
                key={voice}
                catalog={catalog}
                textOnly={voice === 'texto'}
                onEffect={applyEffect}
                onSearchLocal={writeLocally}
                onClose={() => setVoice(null)}
              />
            </Suspense>
          </VoiceBoundary>
        )}

        {shown === 'inicio' && (
          <Home
            products={products}
            capturedAt={snapshot.capturedAt}
            matches={matches}
            notFound={notFound}
            showCatalog={showCatalog}
            writing={writing}
            voiceActive={voice !== null}
            onTalk={askToTalk}
            onWrite={() => setWriting(true)}
            onSearch={search}
            onShowCatalog={() => {
              clearSearch();
              setShowCatalog(true);
            }}
            onPick={(id) => openProduct(id, pendingBudget)}
          />
        )}

        {shown === 'comparacion' && product && (
          <Comparison
            key={product.id}
            product={product}
            offers={offers}
            capturedAt={snapshot.capturedAt}
            shippingNote={snapshot.shippingNote}
            budget={budget}
            onChoose={chooseOffer}
            onBack={goHome}
          />
        )}

        {shown === 'tienda' && product && offer && (
          <GoToStore
            key={offer.id}
            product={product}
            offer={offer}
            onLeave={() => {
              // Con empate, cualquiera de las opciones empatadas es «la de menor precio».
              finishRun(true, cheapestIds(offers).includes(offer.id));
              // Al salir a la tienda, la conversación termina y el micrófono se libera.
              setVoice(null);
            }}
            onShare={() => setVoice(null)}
            onBack={() => go('comparacion')}
            onHome={goHome}
          />
        )}

        {shown === 'privacidad' && <Privacy onClear={clearAll} onBack={goHome} />}

        {shown === 'prueba' && (
          <TestSheet attempts={attempts} onStart={startRun} onClear={() => setConfirmClear(true)} onBack={goHome} />
        )}

        {voice === null && (shown === 'comparacion' || shown === 'tienda') && (
          <button type="button" className="btn btn--secondary btn--wide" onClick={askToTalk}>
            <span aria-hidden="true">🎙</span>
            Hablar con Javiera
          </button>
        )}
      </main>

      <footer className="site-footer">
        <div className="btn-row">
          <button type="button" className="btn btn--secondary" onClick={openHelp}>
            Ayuda
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => go('privacidad')}>
            Privacidad
          </button>
          {teamEntry && (
            <button type="button" className="btn btn--secondary" onClick={() => go('prueba')}>
              Hoja de prueba (equipo)
            </button>
          )}
        </div>
        <p>{uiTexts.ai}</p>
        <p>Usted decide y usted paga, en la tienda. Esta página no cobra ni pide sus datos.</p>
        <p className="soft">Prototipo del equipo «hola mundo», Hackathon Tertulias 2026. No tiene alianzas con las tiendas.</p>
      </footer>

      {micConsent && (
        <MicConsent
          onAccept={() => {
            stopSpeaking();
            setMicConsent(false);
            setVoice('voz');
          }}
          onWrite={() => {
            stopSpeaking();
            setMicConsent(false);
            setVoice('texto');
          }}
          onDecline={() => {
            stopSpeaking();
            setMicConsent(false);
            setWriting(true);
          }}
        />
      )}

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
