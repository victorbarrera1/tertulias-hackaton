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
import { runAnyTool, type Catalog, type ToolEffect, type ToolName } from '../lib/voiceTools.ts';
import { catalogPhrase } from '../lib/format.ts';
import { MicIcon } from './MicIcon.tsx';

// Asistente de voz «Javiera» (ElevenLabs Agents).
//
// Este archivo se carga solo después de que la persona acepta el aviso (quién procesa la voz, para
// qué y cuánto se guarda). Antes de eso, nada de este código corre y nada viaja a ElevenLabs.
// Ojo: ocultar un dato en pantalla no evita que el proveedor reciba el audio. Por eso la página le
// pide a la persona que no diga datos personales, y Javiera no los pide.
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
  /** Hay otra pantalla a la vista: la conversación se muestra como una barra arriba. */
  compact: boolean;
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

function Panel({ catalog, textOnly, onEffect, context, compact, onMicBlocked, onSearchLocal, onClose }: VoiceAssistantProps) {
  const { startSession, endSession, sendUserMessage, sendContextualUpdate } = useConversationControls();
  const { status } = useConversationStatus();
  const { isSpeaking } = useConversationMode();
  const { isMuted, setMuted } = useConversationInput();
  const [lines, setLines] = useState<Line[]>([]);
  const [failed, setFailed] = useState(false);
  const [ended, setEnded] = useState(false);
  /** El navegador está preguntando si puede usar el micrófono. */
  const [asking, setAsking] = useState(false);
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

  // Las 8 herramientas. Responden con datos de la revisión guardada. Solo confirmPurchase compra,
  // y únicamente una propuesta vigente que cumpla el permiso de compras de la familia.
  const tool = (name: ToolName) => async (params: Record<string, unknown>) => {
    try {
      const outcome = await runAnyTool(name, catalog, params);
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
  useConversationClientTool('proposePurchase', tool('proposePurchase'));
  useConversationClientTool('confirmPurchase', tool('confirmPurchase'));
  useConversationClientTool('askFamilyPermission', tool('askFamilyPermission'));

  const open = async (transport: Transport) => {
    session.current.transport = transport;
    session.current.connectedAt = 0;
    const permission = await askPermission(transport);
    if (!alive.current) return;
    const options = {
      textOnly,
      // El saludo de Javiera nombra los productos del catálogo: la persona sabe de entrada qué puede pedir.
      dynamicVariables: { productos: catalogPhrase(catalog.products.map((product) => product.name)) },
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
    stopSpeaking();
    session.current = { transport: 'webrtc', connectedAt: 0, userSpoke: false, retried: false };

    if (!textOnly) {
      // Se pide el micrófono aquí para saber con claridad si el navegador lo permite.
      setAsking(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        for (const track of stream.getTracks()) track.stop();
        if (!alive.current) return;
        setAsking(false);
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

  // Una sola cosa por pantalla: una pregunta grande que dice qué pasa, con texto.
  let big = 'Micrófono apagado';
  let on = false;
  let problem = false;
  if (failed) {
    big = 'No pude conectar con Javiera';
    problem = true;
  } else if (asking) {
    big = 'Permita el micrófono';
  } else if (connecting || (!connected && !ended)) {
    big = 'Conectando…';
  } else if (connected && textOnly) {
    big = compact ? 'Por escrito' : 'Escríbale a Javiera';
  } else if (connected && isMuted) {
    big = 'Micrófono apagado';
  } else if (connected && isSpeaking) {
    big = 'Javiera le responde…';
    on = true;
  } else if (connected) {
    big = 'La escucho';
    on = true;
  } else if (ended) {
    big = 'La conversación terminó';
  }
  const micLine = on ? 'El micrófono está encendido.' : 'El micrófono está apagado.';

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

  const finish = () => {
    endSession();
    onClose();
  };

  const lastAgent = [...lines].reverse().find((line) => line.who === 'agent');
  const lastUser = [...lines].reverse().find((line) => line.who === 'user');
  const said = lastAgent?.text ?? (asking ? uiTexts.mic.allow : connected ? 'Puede preguntar: ¿Qué productos tienen?' : '');

  const stopButton = (
    <button type="button" className="quiet-btn" onClick={finish}>
      Terminar
    </button>
  );

  const muteButton = connected && !textOnly && (
    <button type="button" className="quiet-btn" onClick={() => setMuted(!isMuted)} aria-pressed={isMuted}>
      {isMuted ? 'Encender micrófono' : 'Apagar micrófono'}
    </button>
  );

  /** «Repetir»: Javiera dice de nuevo lo último. Sirve si la persona no alcanzó a oír. */
  const repeatButton = connected && lastAgent && (
    <button
      type="button"
      className="quiet-btn"
      onClick={() => {
        sendUserMessage('Repita lo último, por favor.');
      }}
    >
      Repetir
    </button>
  );

  const writeRow = connected && textOnly && (
    <form className="elder-bar__write" onSubmit={send}>
      <label className="sr-only" htmlFor="mensaje-javiera">
        Escríbale a Javiera
      </label>
      <input
        id="mensaje-javiera"
        className="input"
        type="text"
        autoComplete="off"
        placeholder="Escríbale a Javiera"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
      />
      <button type="submit" className="quiet-btn">
        Enviar
      </button>
    </form>
  );

  // Con otra pantalla a la vista (opciones, resumen, guía), la conversación queda en una barra
  // arriba: qué pasa con el micrófono, lo último que dijo Javiera y el botón para terminar.
  if (compact && !problem && !ended) {
    return (
      <section className="elder-bar" aria-label="Conversación con Javiera">
        <div className="elder-bar__row">
          <p className={on ? 'elder-bar__state elder-bar__state--on' : 'elder-bar__state'} role="status">
            <MicIcon size={28} />
            <span>
              {big}
              <span className="sr-only"> {micLine}</span>
            </span>
          </p>
          {stopButton}
        </div>
        {said !== '' && (
          <p className={textOnly ? 'elder-bar__said elder-bar__said--one' : 'elder-bar__said'} aria-live={textOnly ? 'polite' : 'off'}>
            {said}
          </p>
        )}
        {(repeatButton || muteButton) && (
          <div className="elder-bar__controls">
            {repeatButton}
            {muteButton}
          </div>
        )}
        {writeRow}
      </section>
    );
  }

  return (
    <section className="elder" aria-label="Conversación con Javiera">
      <div className="elder-top">
        {!problem && !ended && repeatButton}
        {muteButton}
        {!problem && !ended && stopButton}
      </div>

      <div className="elder-center">
        {!textOnly && (
          <div className={problem || ended ? 'mic-ring mic-ring--warn' : on ? 'mic-ring mic-ring--on' : 'mic-ring'} aria-hidden="true">
            <span className="mic">
              <MicIcon size={72} />
            </span>
          </div>
        )}
        <p className="elder-q" role="status">
          {big}
          <span className="sr-only"> {micLine}</span>
        </p>
        {problem && <p className="elder-sub">{uiTexts.voice.failed}</p>}
        {ended && !problem && <p className="elder-sub">{uiTexts.voice.ended}</p>}
        {!problem && !ended && said !== '' && (
          <p className="elder-sub elder-said" aria-live={textOnly ? 'polite' : 'off'}>
            {said}
          </p>
        )}
        {lastUser && !problem && !ended && <p className="elder-heard">Le entendí: «{lastUser.text}»</p>}
      </div>

      {(problem || ended) && (
        <div className="screen-actions">
          <button type="button" className="yes" onClick={onSearchLocal}>
            Buscar escribiendo
          </button>
          <button type="button" className="no" onClick={() => void connect()}>
            {textOnly ? 'Conectar de nuevo' : 'Hablar de nuevo'}
          </button>
        </div>
      )}

      {writeRow}
      {!textOnly && !problem && !ended && (
        <p className="elder-hint optional">Su voz no se graba. Es una demostración: las compras son de prueba.</p>
      )}
    </section>
  );
}

export default function VoiceAssistant(props: VoiceAssistantProps) {
  return (
    <ConversationProvider>
      <Panel {...props} />
    </ConversationProvider>
  );
}
