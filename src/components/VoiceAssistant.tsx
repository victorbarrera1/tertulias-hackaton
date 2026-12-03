import {
  ConversationProvider,
  useConversationClientTool,
  useConversationControls,
  useConversationInput,
  useConversationMode,
  useConversationStatus,
} from '@elevenlabs/react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { uiTexts } from '../data/index.ts';
import { maskPersonalData } from '../lib/privacy.ts';
import { stopSpeaking } from '../lib/speech.ts';
import { runTool, type Catalog, type ToolEffect, type ToolName } from '../lib/voiceTools.ts';

// Asistente de voz «Javiera» (ElevenLabs Agents).
//
// Este archivo se carga solo después de que la persona acepta usar el micrófono.
// Antes de eso, nada de este código corre y nada viaja a ElevenLabs.
// La conversación escrita vive en la memoria de esta pantalla: se borra al cerrarla.

interface Line {
  id: number;
  who: 'user' | 'agent';
  text: string;
}

export interface VoiceAssistantProps {
  catalog: Catalog;
  /** Sin micrófono ni audio: la persona le escribe a la asistente. */
  textOnly: boolean;
  /** La página muestra lo mismo que dice la asistente. */
  onEffect: (effect: ToolEffect) => void;
  /** Lo que hay en pantalla, para que la asistente lo sepa. Sin datos personales. */
  context: string;
  /** El navegador no dio el micrófono: se sigue por escrito, sin Javiera. */
  onMicBlocked: () => void;
  /** La voz falló y la persona prefiere buscar escribiendo, sin Javiera. */
  onSearchLocal: () => void;
  onClose: () => void;
}

type Permission = { token: string } | { signedUrl: string };
type Transport = 'webrtc' | 'websocket';

/** Si la conversación se corta antes de este tiempo y la persona no alcanzó a hablar, se reintenta. */
const EARLY_CUT_MS = 20_000;

/** «?conexion=websocket» fuerza la conexión simple. Sirve si la red del lugar bloquea la principal. */
function forcedWebsocket(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('conexion') === 'websocket';
  } catch {
    return false;
  }
}

async function askPermission(mode: Transport): Promise<Permission> {
  const response = await fetch(mode === 'websocket' ? '/api/permiso-voz?modo=websocket' : '/api/permiso-voz', {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error(`permiso ${response.status}`);
  const body: unknown = await response.json();
  if (body && typeof body === 'object') {
    const data = body as Record<string, unknown>;
    if (typeof data.token === 'string') return { token: data.token };
    if (typeof data.signedUrl === 'string') return { signedUrl: data.signedUrl };
  }
  throw new Error('permiso sin datos');
}

function Panel({ catalog, textOnly, onEffect, context, onMicBlocked, onSearchLocal, onClose }: VoiceAssistantProps) {
  const { startSession, endSession, sendUserMessage, sendContextualUpdate } = useConversationControls();
  const { status } = useConversationStatus();
  const { isSpeaking } = useConversationMode();
  const { isMuted, setMuted } = useConversationInput();
  const [lines, setLines] = useState<Line[]>([]);
  const [failed, setFailed] = useState(false);
  const [ended, setEnded] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);
  const session = useRef({ transport: 'webrtc' as Transport, connectedAt: 0, userSpoke: false, retried: false });
  const [draft, setDraft] = useState('');
  const nextId = useRef(1);
  const started = useRef(false);
  /** false cuando el panel se cerró: ningún permiso ni reintento pendiente puede abrir otra conversación. */
  const alive = useRef(true);

  const addLine = (who: Line['who'], text: string) => {
    // Un RUT, un teléfono o una tarjeta no se muestran en pantalla.
    const clean = maskPersonalData(text.trim());
    if (clean === '') return;
    if (who === 'user') session.current.userSpoke = true;
    setLines((list) => {
      const last = list[list.length - 1];
      // El mismo texto dos veces seguidas se muestra una sola vez.
      if (last && last.who === who && last.text === clean) return list;
      return [...list, { id: nextId.current++, who, text: clean }];
    });
  };

  // Las 5 herramientas. Todas responden con datos de la revisión guardada. Ninguna paga.
  const tool = (name: ToolName) => (params: Record<string, unknown>) => {
    try {
      const outcome = runTool(name, catalog, params);
      onEffect(outcome.effect);
      return outcome.result;
    } catch {
      return JSON.stringify({ error: 'La herramienta falló. No invente el resultado.' });
    }
  };
  useConversationClientTool('searchProducts', tool('searchProducts'));
  useConversationClientTool('compareProducts', tool('compareProducts'));
  useConversationClientTool('getProductDetails', tool('getProductDetails'));
  useConversationClientTool('getCostSummary', tool('getCostSummary'));
  useConversationClientTool('navigateTo', tool('navigateTo'));

  const open = async (transport: Transport) => {
    session.current.transport = transport;
    session.current.connectedAt = 0;
    const permission = await askPermission(transport);
    if (!alive.current) return;
    const options = {
      textOnly,
      onConnect: () => {
        session.current.connectedAt = Date.now();
      },
      onMessage: (payload: { message?: string; role?: string; source?: string }) => {
        addLine((payload.role ?? payload.source) === 'user' ? 'user' : 'agent', payload.message ?? '');
      },
      onDisconnect: (details: { reason?: string }) => {
        // Solo el motivo técnico. Nunca se registra lo que dijo la persona.
        console.info('[javiera] conversación terminada:', details?.reason ?? 'sin motivo');
        if (!alive.current) return;
        const current = session.current;
        const cutEarly = current.connectedAt > 0 && Date.now() - current.connectedAt < EARLY_CUT_MS && !current.userSpoke;
        if (details?.reason !== 'user' && cutEarly) retryOrFail();
        else setEnded(true);
      },
      onError: () => retryOrFail(),
    };
    if ('token' in permission) {
      startSession({ ...options, conversationToken: permission.token, connectionType: 'webrtc' });
    } else {
      startSession({ ...options, signedUrl: permission.signedUrl, connectionType: 'websocket' });
    }
  };

  // Respaldo: si la conexión principal falla o se corta al empezar, se intenta la otra una vez.
  const retryOrFail = () => {
    if (!alive.current) return;
    const current = session.current;
    if (!current.retried && current.transport === 'webrtc') {
      current.retried = true;
      void open('websocket').catch(() => setFailed(true));
    } else {
      setFailed(true);
    }
  };

  const connect = async () => {
    setFailed(false);
    setEnded(false);
    setMicBlocked(false);
    stopSpeaking();
    session.current = { transport: 'webrtc', connectedAt: 0, userSpoke: false, retried: false };

    if (!textOnly) {
      // Se pide el micrófono aquí para saber con claridad si el navegador lo permite.
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        for (const track of stream.getTracks()) track.stop();
        if (!alive.current) return;
      } catch {
        // Sin permiso para el micrófono: la persona sigue por escrito y puede volver a intentarlo después.
        if (alive.current) onMicBlocked();
        return;
      }
    }

    try {
      // Por escrito no hace falta audio en tiempo real: se usa la conexión simple.
      await open(textOnly || forcedWebsocket() ? 'websocket' : 'webrtc');
    } catch {
      retryOrFail();
    }
  };

  // La conversación empieza al abrir el panel: la persona ya aceptó.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void connect();
    // Solo una vez, al abrir el panel.
  }, []);

  // Al cerrar el panel, la conversación se corta, el micrófono se libera y no queda nada pendiente.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      endSession();
    };
  }, [endSession]);

  const connected = status === 'connected';
  const connecting = status === 'connecting' && !failed;

  // La asistente sabe qué pantalla ve la persona. Así puede dar una instrucción a la vez.
  useEffect(() => {
    if (connected && context !== '') sendContextualUpdate(context);
  }, [connected, context, sendContextualUpdate]);

  let state = 'Micrófono apagado.';
  let icon = '🔇';
  let on = false;
  if (micBlocked) {
    state = 'Micrófono apagado. El navegador no dio permiso para usarlo.';
  } else if (failed) {
    state = 'Micrófono apagado. No hay conexión con Javiera.';
  } else if (connecting) {
    state = 'Conectando con Javiera… El micrófono todavía está apagado.';
    icon = '⏳';
  } else if (connected && textOnly) {
    state = 'Conversación por escrito. El micrófono está apagado.';
    icon = '⌨️';
  } else if (connected && isMuted) {
    state = 'Micrófono apagado. Javiera no la escucha.';
  } else if (connected && isSpeaking) {
    state = 'Javiera está hablando. El micrófono está encendido.';
    icon = '🔊';
    on = true;
  } else if (connected) {
    state = 'Escuchando. El micrófono está encendido.';
    icon = '🎤';
    on = true;
  } else if (ended) {
    state = 'Micrófono apagado. La conversación terminó.';
  }

  const send = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (text === '' || !connected) return;
    // Un RUT, un teléfono o una tarjeta se quitan antes de enviar el mensaje.
    const safe = maskPersonalData(text);
    sendUserMessage(safe);
    addLine('user', safe);
    setDraft('');
  };

  const lastAgent = [...lines].reverse().find((line) => line.who === 'agent');
  const lastUser = [...lines].reverse().find((line) => line.who === 'user');

  const writeForm = (
    <form className="search" onSubmit={send}>
      <div className="field">
        <label className="label" htmlFor="mensaje-javiera">
          Escríbale a Javiera
        </label>
        <input
          id="mensaje-javiera"
          className="input"
          type="text"
          autoComplete="off"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
      </div>
      <button type="submit" className="btn btn--secondary btn--wide">
        Enviar
      </button>
    </form>
  );

  return (
    <>
      {/* El estado del micrófono queda siempre a la vista, con texto. */}
      <p className={on ? 'mic-state mic-state--sticky' : 'mic-state mic-state--off mic-state--sticky'} role="status">
        <span aria-hidden="true">{icon}</span>
        {state}
      </p>

      <section className="card assistant" aria-labelledby="javiera-titulo">
        <h2 id="javiera-titulo">Javiera, asistente de voz</h2>

        {micBlocked && <p className="notice">{uiTexts.voice.micBlocked}</p>}
        {failed && !micBlocked && <p className="notice">{uiTexts.voice.failed}</p>}
        {ended && !failed && <p className="notice">{uiTexts.voice.ended}</p>}

        <div aria-live="polite" className="assistant__last">
          {lastUser && (
            <p className="transcript__line transcript__line--user">
              <span className="transcript__who">Javiera le entendió:</span>
              {lastUser.text}
            </p>
          )}
          {lastAgent ? (
            <p className="transcript__line">
              <span className="transcript__who">Javiera dijo:</span>
              {lastAgent.text}
            </p>
          ) : (
            <p className="soft">Aquí aparece, escrito, lo que diga Javiera y lo que ella le entienda a usted.</p>
          )}
        </div>

        <div className="btn-stack">
          {(connected || connecting) && (
            <button
              type="button"
              className="btn btn--wide btn--big"
              onClick={() => {
                endSession();
                onClose();
              }}
            >
              Terminar conversación
            </button>
          )}
          {connected && !textOnly && (
            <button type="button" className="btn btn--secondary btn--wide" onClick={() => setMuted(!isMuted)}>
              {isMuted ? 'Encender el micrófono' : 'Apagar el micrófono'}
            </button>
          )}
          {(failed || ended) && (
            <>
              <button type="button" className="btn btn--wide btn--big" onClick={onSearchLocal}>
                Buscar escribiendo
              </button>
              <button type="button" className="btn btn--secondary btn--wide" onClick={() => void connect()}>
                {textOnly ? 'Conectar de nuevo' : 'Hablar de nuevo'}
              </button>
              <button type="button" className="btn btn--secondary btn--wide" onClick={onClose}>
                Cerrar
              </button>
            </>
          )}
        </div>

        {connected && textOnly && writeForm}

        <details className="assistant__more">
          <summary>Ver toda la conversación{connected && !textOnly ? ' o escribir en vez de hablar' : ''}</summary>
          {lines.length === 0 ? (
            <p className="soft">Todavía no hay mensajes.</p>
          ) : (
            <ol className="transcript" aria-label="Conversación completa">
              {lines.map((line) => (
                <li key={line.id} className={line.who === 'user' ? 'transcript__line transcript__line--user' : 'transcript__line'}>
                  <span className="transcript__who">{line.who === 'user' ? 'Usted:' : 'Javiera:'}</span>
                  {line.text}
                </li>
              ))}
            </ol>
          )}
          {connected && !textOnly && writeForm}
        </details>

        <p className="soft">Su voz no se graba. Javiera no paga ni compra: usted decide.</p>
      </section>
    </>
  );
}

export default function VoiceAssistant(props: VoiceAssistantProps) {
  return (
    <ConversationProvider>
      <Panel {...props} />
    </ConversationProvider>
  );
}
