// Reglas de la captura de precios. Este archivo no sale a la red por su cuenta: recibe desde afuera
// cómo leer robots.txt y cómo visitar una página. Así se prueba con datos de ejemplo
// (tests/captura.test.ts), sin visitar ninguna tienda.
//
// Qué asegura:
//   1. Antes de visitar una tienda, se leen sus reglas (robots.txt). Si no se pueden verificar, esa
//      tienda queda suspendida.
//   2. Solo se visitan páginas de producto que esas reglas permiten, y solo las rutas anotadas en
//      scripts/price-policy.json.
//   3. Hay un máximo de páginas por tienda en cada corrida y una pausa mínima entre visitas.
//   4. Si la tienda niega el acceso (401, 403, 451) o muestra un captcha, esa tienda queda
//      suspendida por el resto de la corrida. No se prueba otra dirección, otra ruta ni otro proxy.
//   5. Ante un 429 se respeta Retry-After, se reintenta una sola vez y, si se repite, se suspende.
//   6. Una tienda marcada «en pausa» no se visita: ni su robots.txt.
//
// Un robots.txt que permite leer no es una licencia para usar los datos: ver docs/fuentes-de-precios.md.

import { open, readFile, unlink } from 'node:fs/promises';

/** Espera máxima que se acepta por un Retry-After. Si la tienda pide más, se suspende. */
export const MAX_RETRY_WAIT_MS = 120_000;
/** Espera cuando llega un 429 sin Retry-After. */
export const DEFAULT_RETRY_WAIT_MS = 60_000;
/** Un candado más viejo que esto se considera abandonado. */
export const LOCK_STALE_MS = 60 * 60_000;

// ----- robots.txt -----

/** Lee un robots.txt. Devuelve los grupos de reglas por agente. */
export function parseRobots(text) {
  const groups = [];
  let current = null;
  let lastWasAgent = false;
  for (const raw of String(text).split(/\r?\n/)) {
    const line = raw.replace(/#.*$/, '').trim();
    if (line === '') continue;
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    const field = line.slice(0, colon).trim().toLowerCase();
    const value = line.slice(colon + 1).trim();
    if (field === 'user-agent') {
      // Varios User-agent seguidos comparten las reglas que vienen después.
      if (!current || !lastWasAgent) {
        current = { agents: [], rules: [] };
        groups.push(current);
      }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else if (field === 'allow' || field === 'disallow') {
      lastWasAgent = false;
      if (!current) continue;
      // «Disallow:» vacío no prohíbe nada.
      if (value === '') continue;
      current.rules.push({ allow: field === 'allow', path: value });
    } else {
      lastWasAgent = false;
    }
  }
  return { groups };
}

function ruleMatches(rulePath, urlPath) {
  const anchored = rulePath.endsWith('$');
  const body = anchored ? rulePath.slice(0, -1) : rulePath;
  const pattern = body.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  return new RegExp(`^${pattern}${anchored ? '$' : ''}`).test(urlPath);
}

/**
 * ¿Las reglas dejan a este agente leer esta ruta? Se usa el grupo del agente si existe; si no, el
 * grupo «*». Entre las reglas que calzan gana la más larga; si empatan, gana «Allow».
 */
export function robotsAllows(robots, agents, urlPath) {
  const names = agents.map((agent) => agent.toLowerCase());
  const own = robots.groups.filter((group) => group.agents.some((agent) => agent !== '*' && names.some((name) => name.includes(agent) || agent.includes(name))));
  const groups = own.length > 0 ? own : robots.groups.filter((group) => group.agents.includes('*'));
  let best = null;
  for (const group of groups) {
    for (const rule of group.rules) {
      if (!ruleMatches(rule.path, urlPath)) continue;
      const length = rule.path.replace(/\*|\$/g, '').length;
      if (!best || length > best.length || (length === best.length && rule.allow && !best.allow)) best = { allow: rule.allow, length };
    }
  }
  return best ? best.allow : true;
}

/** ¿La respuesta parece un robots.txt de verdad? Una página de bloqueo o de inicio no sirve. */
export function looksLikeRobots(text) {
  const value = String(text ?? '').trim();
  if (value === '' || /^<(!doctype|html|head|body)/i.test(value)) return false;
  return /^\s*(user-agent|sitemap|allow|disallow)\s*:/im.test(value);
}

// ----- señales de bloqueo -----

const BLOCK_SIGNS = [
  /captcha/i,
  /are you (a )?(human|robot)/i,
  /verif(y|ique|icar) (you are|que (usted )?(es|eres)) (human|humano|una persona)/i,
  /access denied/i,
  /acceso denegado/i,
  /unusual traffic|tráfico inusual/i,
  /px-captcha|perimeterx|cf-challenge|challenge-platform|datadome/i,
];

/** ¿La página es un captcha o un bloqueo en vez del producto? */
export function looksBlocked(html) {
  const text = String(html ?? '');
  // Una ficha de producto real es larga y trae datos estructurados; un bloqueo es corto.
  if (/application\/ld\+json/i.test(text) && text.length > 20_000) return false;
  return BLOCK_SIGNS.some((sign) => sign.test(text));
}

/** Lee Retry-After: segundos («30») o una fecha HTTP. Devuelve milisegundos, o null si no se entiende. */
export function retryAfterMs(value, now = Date.now()) {
  if (value === null || value === undefined || String(value).trim() === '') return null;
  const text = String(value).trim();
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  const date = Date.parse(text);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}

// ----- la compuerta por tienda -----

/**
 * Crea la compuerta que decide, tienda por tienda, si una página se puede visitar.
 *
 * @param {{
 *   policy: { agents: string[], stores: Record<string, { hosts: string[], paused?: boolean, pausedReason?: string, productPaths: string[], maxPagesPerRun: number, minIntervalMs: number }> },
 *   loadRobots: (host: string) => Promise<{ status: number, text: string }>,
 *   scrape: (url: string) => Promise<{ status?: number | null, html?: string, retryAfter?: string | null, error?: string | null }>,
 *   sleep: (ms: number) => Promise<void>,
 *   now?: () => number,
 *   log?: (line: string) => void,
 * }} deps
 */
export function createCapture({ policy, loadRobots, scrape, sleep, now = () => Date.now(), log = () => {} }) {
  /** Por tienda: reglas leídas, visitas, última visita y, si corresponde, por qué está suspendida. */
  const state = new Map();

  function stateOf(storeId) {
    let entry = state.get(storeId);
    if (!entry) {
      const store = policy.stores[storeId];
      entry = { robots: null, visits: 0, lastVisit: 0, suspended: null };
      if (!store) entry.suspended = 'tienda desconocida: no está en scripts/price-policy.json';
      else if (store.paused) entry.suspended = `en pausa: ${store.pausedReason ?? 'sin motivo anotado'}`;
      state.set(storeId, entry);
    }
    return entry;
  }

  function suspend(storeId, reason) {
    const entry = stateOf(storeId);
    if (!entry.suspended) {
      entry.suspended = reason;
      log(`  ⏸ ${storeId}: suspendida por esta corrida (${reason}). No se visitan más páginas de esta tienda.`);
    }
    return { ok: false, suspended: true, reason: entry.suspended };
  }

  async function ensureRobots(storeId, host) {
    const entry = stateOf(storeId);
    if (entry.robots) return true;
    let reply;
    try {
      reply = await loadRobots(host);
    } catch {
      suspend(storeId, 'no se pudo leer su robots.txt: reglas no verificables');
      return false;
    }
    if (reply.status !== 200 || !looksLikeRobots(reply.text)) {
      suspend(storeId, `su robots.txt no se pudo verificar (respuesta ${reply.status})`);
      return false;
    }
    entry.robots = parseRobots(reply.text);
    return true;
  }

  /** Visita una página de producto, si las reglas lo permiten. */
  async function visit(storeId, url) {
    const entry = stateOf(storeId);
    if (entry.suspended) return { ok: false, suspended: true, reason: entry.suspended };
    const store = policy.stores[storeId];

    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return { ok: false, suspended: false, reason: 'dirección mal escrita' };
    }
    if (parsed.protocol !== 'https:' || !store.hosts.includes(parsed.hostname)) {
      return { ok: false, suspended: false, reason: 'dirección de otra tienda: se omite' };
    }
    if (!store.productPaths.some((pattern) => new RegExp(pattern).test(parsed.pathname))) {
      return { ok: false, suspended: false, reason: 'no es una ruta de producto anotada para esta tienda: se omite' };
    }
    if (!(await ensureRobots(storeId, parsed.hostname))) return { ok: false, suspended: true, reason: entry.suspended };
    if (!robotsAllows(entry.robots, policy.agents, parsed.pathname + parsed.search)) {
      // Las reglas de la tienda no dejan leer esa ruta: no se insiste con otra.
      return suspend(storeId, 'su robots.txt no permite leer esa ruta');
    }
    if (entry.visits >= store.maxPagesPerRun) {
      return { ok: false, suspended: false, reason: `se llegó al máximo de ${store.maxPagesPerRun} páginas de esta tienda por corrida` };
    }

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const wait = entry.lastVisit + store.minIntervalMs - now();
      if (entry.lastVisit > 0 && wait > 0) await sleep(wait);
      entry.visits += 1;
      entry.lastVisit = now();
      const result = await scrape(url);
      const status = result.status ?? null;

      if (status === 429) {
        const asked = retryAfterMs(result.retryAfter, now());
        const pause = asked ?? DEFAULT_RETRY_WAIT_MS;
        if (attempt === 2) return suspend(storeId, 'respondió 429 dos veces: pide menos visitas');
        if (pause > MAX_RETRY_WAIT_MS) return suspend(storeId, `respondió 429 y pide esperar ${Math.round(pause / 1000)} s`);
        log(`  … ${storeId}: respondió 429. Se esperan ${Math.round(pause / 1000)} s y se reintenta una sola vez.`);
        await sleep(pause);
        continue;
      }
      if (status === 401 || status === 403 || status === 451) return suspend(storeId, `denegó el acceso (${status})`);
      if (looksBlocked(result.html)) return suspend(storeId, 'mostró un captcha o una página de bloqueo');
      if (result.error) return { ok: false, suspended: false, reason: result.error };
      if (status !== null && status >= 400) return { ok: false, suspended: false, reason: `la tienda respondió ${status}` };
      return { ok: true, html: result.html ?? '' };
    }
    return suspend(storeId, 'no respondió después de un reintento');
  }

  /** Resumen por tienda, para el informe de la corrida. */
  function report() {
    return Object.fromEntries(
      Object.keys(policy.stores).map((storeId) => {
        const entry = stateOf(storeId);
        return [storeId, { visits: entry.visits, suspended: entry.suspended }];
      }),
    );
  }

  return { visit, report, isSuspended: (storeId) => stateOf(storeId).suspended !== null };
}

// ----- candado: una sola corrida a la vez -----

function defaultAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * Toma el candado de la captura. false si ya hay otra corrida en curso. Un candado de un proceso que
 * ya no existe, o muy viejo, se reemplaza.
 */
export async function acquireLock(file, { now = () => Date.now(), isAlive = defaultAlive, pid = process.pid } = {}) {
  const content = JSON.stringify({ pid, startedAt: now() });
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const handle = await open(file, 'wx');
      await handle.writeFile(content, 'utf8');
      await handle.close();
      return true;
    } catch (error) {
      if (error?.code !== 'EEXIST') throw error;
      let holder = null;
      try {
        holder = JSON.parse(await readFile(file, 'utf8'));
      } catch {
        // Un candado ilegible se trata como abandonado.
      }
      const fresh = holder && typeof holder.startedAt === 'number' && now() - holder.startedAt < LOCK_STALE_MS;
      if (fresh && typeof holder.pid === 'number' && isAlive(holder.pid)) return false;
      await unlink(file).catch(() => {});
    }
  }
  return false;
}

export async function releaseLock(file) {
  await unlink(file).catch(() => {});
}
