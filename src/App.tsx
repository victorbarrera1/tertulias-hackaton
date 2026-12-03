import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Comparison } from './components/Comparison.tsx';
import { ConfirmDialog } from './components/ConfirmDialog.tsx';
import { GoToStore } from './components/GoToStore.tsx';
import { HelpDialog } from './components/HelpDialog.tsx';
import { Home } from './components/Home.tsx';
import { ListenButton } from './components/ListenButton.tsx';
import { MicConsent } from './components/MicConsent.tsx';
import { Privacy } from './components/Privacy.tsx';
import { TestSheet, type TestStart } from './components/TestSheet.tsx';
import { VoiceBoundary } from './components/VoiceBoundary.tsx';
import { APP_NAME, findProduct, products, snapshot, stores, uiTexts } from './data/index.ts';
import { durationText } from './lib/attempts.ts';
import { rankOffers } from './lib/compare.ts';
import { parseBudget, searchCatalog } from './lib/search.ts';
import { stopSpeaking } from './lib/speech.ts';
import { clearState, loadState, saveState } from './lib/storage.ts';
import { VoiceAutoContext } from './lib/useSpeech.ts';
import type { ToolEffect } from './lib/voiceTools.ts';
import type { Attempt, CatalogProduct, Screen } from './types.ts';

// La asistente de voz se carga solo cuando la persona acepta usarla.
const VoiceAssistant = lazy(() => import('./components/VoiceAssistant.tsx'));

/** «?javiera=texto» abre la asistente por escrito, sin micrófono. Sirve para probar sin audio. */
function textModeFromUrl(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('javiera') === 'texto';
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
  const [voiceAuto, setVoiceAuto] = useState(initial.voiceAuto);
  const [attempts, setAttempts] = useState<Attempt[]>(initial.attempts);

  const [screen, setScreen] = useState<Screen>('inicio');
  const [productId, setProductId] = useState<string | null>(null);
  const [offerId, setOfferId] = useState<string | null>(null);
  const [matches, setMatches] = useState<CatalogProduct[]>([]);
  const [notFound, setNotFound] = useState<string | null>(null);
  const [budget, setBudget] = useState<number | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [micConsent, setMicConsent] = useState(false);
  /** La persona aceptó hablar con la asistente. Vale solo para esta visita. */
  const [voice, setVoice] = useState<null | 'voz' | 'texto'>(null);
  const [textMode] = useState(textModeFromUrl);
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
  const offerIndex = offers.findIndex((item) => item.id === offerId);
  const offer = offerIndex >= 0 ? offers[offerIndex] : undefined;

  // Si falta el producto o la oferta, se muestra la pantalla anterior que sí tiene datos.
  let shown: Screen = screen;
  if (shown === 'tienda' && !offer) shown = 'comparacion';
  if (shown === 'comparacion' && (!product || offers.length === 0)) shown = 'inicio';

  const go = (next: Screen) => {
    stopSpeaking();
    setScreen(next);
  };

  const goHome = () => {
    setMatches([]);
    setNotFound(null);
    go('inicio');
  };

  const openProduct = (id: string, withBudget: number | null = null) => {
    setProductId(id);
    setOfferId(null);
    setBudget(withBudget);
    setMatches([]);
    setNotFound(null);
    go('comparacion');
  };

  const search = (query: string) => {
    const text = query.trim();
    if (text === '') {
      setMatches([]);
      setNotFound(null);
      return;
    }
    const found = searchCatalog(products, text);
    if (found.length === 0) {
      // «No sé» antes que inventar: si no está en la revisión, se dice.
      setMatches([]);
      setNotFound(text);
    } else if (found.length === 1) {
      openProduct(found[0].id, parseBudget(text));
    } else {
      setNotFound(null);
      setMatches(found);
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
    goHome();
  };

  // La página muestra lo mismo que dice la asistente.
  const applyEffect = (effect: ToolEffect) => {
    if (effect.kind === 'product') {
      openProduct(effect.productId);
    } else if (effect.kind === 'offer') {
      setProductId(effect.productId);
      setOfferId(effect.offerId);
      setMatches([]);
      setNotFound(null);
      go('tienda');
    } else if (effect.kind === 'screen') {
      if (effect.screen === 'inicio') goHome();
      else go(effect.screen);
    }
  };

  const voiceOffer = voice === null && (shown === 'inicio' || shown === 'comparacion') && (
    <section className="card assistant" aria-labelledby="javiera-oferta">
      <h2 id="javiera-oferta">
        <span aria-hidden="true">🎤 </span>Hablar con Javiera
      </h2>
      <p>{uiTexts.voice.offer}</p>
      <p className="mic-state mic-state--off">
        <span aria-hidden="true">🔇</span>
        Micrófono apagado.
      </p>
      <div className="btn-stack">
        <button
          type="button"
          className="btn btn--wide btn--big"
          onClick={() => {
            stopSpeaking();
            setMicConsent(true);
          }}
        >
          Hablar con Javiera
        </button>
        {textMode && (
          <button type="button" className="btn btn--secondary btn--wide" onClick={() => setVoice('texto')}>
            Escribirle a Javiera, sin micrófono
          </button>
        )}
        <ListenButton id="voice-offer" texts={[uiTexts.voice.offer]} className="btn btn--secondary btn--wide" />
      </div>
    </section>
  );

  const clearAll = () => {
    clearState();
    setAttempts([]);
    setVoiceAuto(false);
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

      <header className="store-header">
        <p className="store-logo">
          <span className="store-logo__mark" aria-hidden="true">
            DC
          </span>
          {APP_NAME}
        </p>
        <div className="topbar__actions">
          {shown !== 'inicio' && (
            <button type="button" className="btn btn--on-dark" onClick={goHome}>
              Inicio
            </button>
          )}
          <button type="button" className="btn btn--on-dark" onClick={openHelp}>
            Ayuda
          </button>
        </div>
      </header>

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
                catalog={catalog}
                textOnly={voice === 'texto'}
                key={voice}
                onEffect={applyEffect}
                onWriteInstead={() => setVoice('texto')}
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
            voiceAuto={voiceAuto}
            onVoiceAuto={setVoiceAuto}
            onSearch={search}
            onPick={(id) => openProduct(id)}
            voice={voiceOffer}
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
        {shown === 'comparacion' && voiceOffer}

        {shown === 'tienda' && product && offer && (
          <GoToStore
            key={offer.id}
            product={product}
            offer={offer}
            onLeave={() => finishRun(true, offerIndex === 0)}
            onBack={() => go('comparacion')}
            onHome={goHome}
          />
        )}

        {shown === 'privacidad' && <Privacy onClear={clearAll} onBack={goHome} />}

        {shown === 'prueba' && (
          <TestSheet attempts={attempts} onStart={startRun} onClear={() => setConfirmClear(true)} onBack={goHome} />
        )}
      </main>

      <footer className="site-footer">
        <p>{uiTexts.ai}</p>
        <p>Usted decide y usted paga, en la tienda. Esta página no cobra ni pide sus datos.</p>
        <div className="btn-row">
          <button type="button" className="btn btn--secondary" onClick={() => go('privacidad')}>
            Privacidad
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => go('prueba')}>
            Hoja de prueba (equipo)
          </button>
        </div>
        <p className="soft">Prototipo del equipo «hola mundo», Hackathon Tertulias 2026. No tiene alianzas con las tiendas.</p>
      </footer>

      {micConsent && (
        <MicConsent
          onAccept={() => {
            stopSpeaking();
            setMicConsent(false);
            setVoice('voz');
          }}
          onDecline={() => {
            stopSpeaking();
            setMicConsent(false);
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
