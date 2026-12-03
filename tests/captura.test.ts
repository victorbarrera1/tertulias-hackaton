import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  acquireLock,
  createCapture,
  DEFAULT_RETRY_WAIT_MS,
  LOCK_STALE_MS,
  looksBlocked,
  looksLikeRobots,
  parseRobots,
  releaseLock,
  retryAfterMs,
  robotsAllows,
  type CapturePolicy,
  type ScrapeResult,
} from '../scripts/lib/captura.mjs';
import policyFile from '../scripts/price-policy.json';
import sources from '../scripts/price-sources.json';

// La captura de precios, probada con datos de ejemplo: ninguna prueba visita una tienda ni llama a
// Firecrawl. Las respuestas de robots.txt y de las páginas se escriben aquí mismo.

const policy = policyFile as unknown as CapturePolicy;
const AGENTS = policy.agents;

const ROBOTS_OPEN = `User-agent: *
Disallow: /cart
Disallow: /checkout
Allow: /falabella-cl/product/
Sitemap: https://www.falabella.com/sitemap.xml
`;

const ROBOTS_NO_PRODUCTS = `User-agent: *
Disallow: /falabella-cl/product/
`;

const ROBOTS_NO_AI = `User-agent: *
Allow: /

User-agent: GPTBot
User-agent: FirecrawlAgent
Disallow: /
`;

const PRODUCT_PAGE = `<html><head><script type="application/ld+json">{"@type":"Product","name":"Tostador","offers":{"price":"19990"}}</script></head><body>${'x'.repeat(21_000)}</body></html>`;
const CAPTCHA_PAGE = '<html><body><h1>Access Denied</h1><div id="px-captcha"></div></body></html>';

const FALABELLA_1 = 'https://www.falabella.com/falabella-cl/product/110010028/tostador/110010032';
const FALABELLA_2 = 'https://www.falabella.com/falabella-cl/product/120609028/estufa/120609031';
const PARIS_1 = 'https://www.paris.cl/tostador-de-pan-2-rebanadas-tmb8052-856708999.html';
const SODIMAC_1 = 'https://www.sodimac.cl/sodimac-cl/articulo/138598537/Tostador/138598538';

/** Una tienda falsa: anota cada pedido y responde lo que la prueba le indica. */
function fakeWeb({ robots = { status: 200, text: ROBOTS_OPEN }, pages = [] as ScrapeResult[] } = {}) {
  const web = {
    time: 1_000_000,
    robotsRequests: [] as string[],
    scraped: [] as string[],
    slept: [] as number[],
    logs: [] as string[],
    robotsFails: false,
    capture: null as unknown as ReturnType<typeof createCapture>,
  };
  const queue = [...pages];
  web.capture = createCapture({
    policy,
    now: () => web.time,
    sleep: async (ms) => {
      web.slept.push(ms);
      web.time += ms;
    },
    log: (line) => web.logs.push(line),
    loadRobots: async (host) => {
      web.robotsRequests.push(host);
      if (web.robotsFails) throw new Error('sin red');
      return robots;
    },
    scrape: async (url) => {
      web.scraped.push(url);
      return queue.shift() ?? { status: 200, html: PRODUCT_PAGE };
    },
  });
  return web;
}

describe('robots.txt', () => {
  it('entiende Allow, Disallow, comodines y el fin de ruta', () => {
    const robots = parseRobots(`User-agent: *\nDisallow: /buscar\nDisallow: /*?orden=\nAllow: /buscar/ayuda\nDisallow: /*.pdf$\n`);
    expect(robotsAllows(robots, AGENTS, '/producto/1')).toBe(true);
    expect(robotsAllows(robots, AGENTS, '/buscar/zapatos')).toBe(false);
    expect(robotsAllows(robots, AGENTS, '/buscar/ayuda')).toBe(true);
    expect(robotsAllows(robots, AGENTS, '/lista?orden=precio')).toBe(false);
    expect(robotsAllows(robots, AGENTS, '/manual.pdf')).toBe(false);
    expect(robotsAllows(robots, AGENTS, '/manual.pdf.html')).toBe(true);
  });

  it('si la tienda tiene reglas para el robot que visita, valen esas y no las generales', () => {
    const robots = parseRobots(ROBOTS_NO_AI);
    expect(robotsAllows(robots, AGENTS, '/falabella-cl/product/1/x')).toBe(false);
    expect(robotsAllows(robots, ['OtroRobot'], '/falabella-cl/product/1/x')).toBe(true);
  });

  it('una página de bloqueo o vacía no cuenta como robots.txt', () => {
    expect(looksLikeRobots(ROBOTS_OPEN)).toBe(true);
    expect(looksLikeRobots('<!doctype html><html><body>Access Denied</body></html>')).toBe(false);
    expect(looksLikeRobots('')).toBe(false);
    expect(looksLikeRobots('Página no encontrada')).toBe(false);
  });
});

describe('la captura se detiene por tienda', () => {
  it('con reglas que lo permiten, visita la página de producto', async () => {
    const web = fakeWeb();
    const result = await web.capture.visit('falabella', FALABELLA_1);
    expect(result.ok).toBe(true);
    expect(web.robotsRequests).toEqual(['www.falabella.com']);
    expect(web.scraped).toEqual([FALABELLA_1]);
  });

  it('lee robots.txt una sola vez por tienda', async () => {
    const web = fakeWeb();
    await web.capture.visit('falabella', FALABELLA_1);
    await web.capture.visit('falabella', FALABELLA_2);
    expect(web.robotsRequests).toHaveLength(1);
  });

  it('si robots.txt no permite la ruta, suspende la tienda y no visita nada', async () => {
    const web = fakeWeb({ robots: { status: 200, text: ROBOTS_NO_PRODUCTS } });
    const first = await web.capture.visit('falabella', FALABELLA_1);
    expect(first).toMatchObject({ ok: false, suspended: true });
    const second = await web.capture.visit('falabella', FALABELLA_2);
    expect(second).toMatchObject({ ok: false, suspended: true });
    expect(web.scraped).toEqual([]);
    expect(web.capture.isSuspended('falabella')).toBe(true);
    // Otra tienda no queda afectada.
    expect(web.capture.isSuspended('paris')).toBe(false);
  });

  it('si la tienda prohíbe al robot que visita, tampoco se visita', async () => {
    const web = fakeWeb({ robots: { status: 200, text: ROBOTS_NO_AI } });
    expect(await web.capture.visit('falabella', FALABELLA_1)).toMatchObject({ ok: false, suspended: true });
    expect(web.scraped).toEqual([]);
  });

  it('si las reglas no se pueden verificar, suspende la tienda', async () => {
    for (const robots of [
      { status: 500, text: '' },
      { status: 403, text: 'Forbidden' },
      { status: 404, text: 'Not found' },
      { status: 200, text: CAPTCHA_PAGE },
    ]) {
      const web = fakeWeb({ robots });
      const result = await web.capture.visit('falabella', FALABELLA_1);
      expect(result, `robots ${robots.status}`).toMatchObject({ ok: false, suspended: true });
      expect(web.scraped, `robots ${robots.status}`).toEqual([]);
    }
    const down = fakeWeb();
    down.robotsFails = true;
    expect(await down.capture.visit('falabella', FALABELLA_1)).toMatchObject({ ok: false, suspended: true });
    expect(down.scraped).toEqual([]);
  });

  it('si la tienda niega el acceso, se suspende y no se prueba otra dirección', async () => {
    for (const status of [401, 403, 451]) {
      const web = fakeWeb({ pages: [{ status, html: '' }] });
      const blocked = await web.capture.visit('falabella', FALABELLA_1);
      expect(blocked).toMatchObject({ ok: false, suspended: true });
      expect(blocked.ok === false && blocked.reason).toContain(`denegó el acceso (${status})`);
      // La dirección alternativa del mismo producto ya no se visita.
      expect(await web.capture.visit('falabella', FALABELLA_2)).toMatchObject({ ok: false, suspended: true });
      expect(web.scraped).toEqual([FALABELLA_1]);
    }
  });

  it('si la tienda muestra un captcha, se suspende', async () => {
    const web = fakeWeb({ pages: [{ status: 200, html: CAPTCHA_PAGE }] });
    const blocked = await web.capture.visit('falabella', FALABELLA_1);
    expect(blocked.ok === false && blocked.reason).toContain('captcha');
    expect(await web.capture.visit('falabella', FALABELLA_2)).toMatchObject({ suspended: true });
    expect(web.scraped).toHaveLength(1);
    expect(looksBlocked(PRODUCT_PAGE)).toBe(false);
  });

  it('ante un 429 respeta Retry-After y reintenta una sola vez', async () => {
    const web = fakeWeb({ pages: [{ status: 429, retryAfter: '30', html: '' }] });
    const result = await web.capture.visit('falabella', FALABELLA_1);
    expect(result.ok).toBe(true);
    expect(web.slept).toContain(30_000);
    expect(web.scraped).toEqual([FALABELLA_1, FALABELLA_1]);
  });

  it('con dos 429 seguidos, suspende la tienda: no hay tercer intento', async () => {
    const web = fakeWeb({ pages: [{ status: 429, retryAfter: '10', html: '' }, { status: 429, retryAfter: '10', html: '' }] });
    const result = await web.capture.visit('falabella', FALABELLA_1);
    expect(result).toMatchObject({ ok: false, suspended: true });
    expect(web.scraped).toHaveLength(2);
    expect(await web.capture.visit('falabella', FALABELLA_2)).toMatchObject({ suspended: true });
    expect(web.scraped).toHaveLength(2);
  });

  it('si Retry-After pide esperar demasiado, suspende sin reintentar', async () => {
    const web = fakeWeb({ pages: [{ status: 429, retryAfter: '3600', html: '' }] });
    expect(await web.capture.visit('falabella', FALABELLA_1)).toMatchObject({ ok: false, suspended: true });
    expect(web.scraped).toHaveLength(1);
    expect(web.slept).toEqual([]);
  });

  it('un 429 sin Retry-After espera un minuto', async () => {
    const web = fakeWeb({ pages: [{ status: 429, html: '' }] });
    await web.capture.visit('falabella', FALABELLA_1);
    expect(web.slept).toContain(DEFAULT_RETRY_WAIT_MS);
    expect(retryAfterMs('120')).toBe(120_000);
    expect(retryAfterMs('Thu, 03 Dec 2026 15:00:30 GMT', Date.parse('2026-12-03T15:00:00Z'))).toBe(30_000);
    expect(retryAfterMs('pronto')).toBeNull();
  });

  it('una página que no existe no suspende la tienda: es ese producto, no un bloqueo', async () => {
    const web = fakeWeb({ pages: [{ status: 404, html: '' }] });
    const missing = await web.capture.visit('falabella', FALABELLA_1);
    expect(missing).toMatchObject({ ok: false, suspended: false });
    expect((await web.capture.visit('falabella', FALABELLA_2)).ok).toBe(true);
  });

  it('respeta la pausa mínima y el máximo de páginas por tienda', async () => {
    const web = fakeWeb();
    const limit = policy.stores.falabella.maxPagesPerRun;
    for (let i = 0; i < limit; i += 1) expect((await web.capture.visit('falabella', FALABELLA_1)).ok).toBe(true);
    expect(web.slept).toHaveLength(limit - 1);
    expect(web.slept.every((ms) => ms === policy.stores.falabella.minIntervalMs)).toBe(true);
    const extra = await web.capture.visit('falabella', FALABELLA_1);
    expect(extra).toMatchObject({ ok: false, suspended: false });
    expect(extra.ok === false && extra.reason).toContain('máximo');
    expect(web.scraped).toHaveLength(limit);
    expect(web.capture.report().falabella).toEqual({ visits: limit, suspended: null });
  });

  it('no visita direcciones de otro sitio ni rutas que no son de producto', async () => {
    const web = fakeWeb();
    for (const url of [
      'https://www.ripley.cl/tostador',
      'http://www.falabella.com/falabella-cl/product/1/x',
      'https://www.falabella.com/falabella-cl/search?Ntt=tostador',
      'https://api.falabella.com/falabella-cl/product/1/x',
      'no es una dirección',
    ]) {
      expect(await web.capture.visit('falabella', url), url).toMatchObject({ ok: false, suspended: false });
    }
    expect(web.scraped).toEqual([]);
    expect(web.robotsRequests).toEqual([]);
  });

  it('Sodimac está en pausa: no se lee su robots.txt ni se visita ninguna página', async () => {
    expect(policy.stores.sodimac.paused).toBe(true);
    const web = fakeWeb();
    const result = await web.capture.visit('sodimac', SODIMAC_1);
    expect(result).toMatchObject({ ok: false, suspended: true });
    expect(result.ok === false && result.reason).toContain('en pausa');
    expect(web.robotsRequests).toEqual([]);
    expect(web.scraped).toEqual([]);
    // Las otras tiendas siguen.
    expect((await web.capture.visit('paris', PARIS_1)).ok).toBe(true);
  });
});

describe('reglas por tienda (scripts/price-policy.json)', () => {
  it('cada página anotada es de su tienda y es una ruta de producto', () => {
    for (const product of sources.products) {
      for (const source of product.sources as { store: string; url: string; alternatives?: string[] }[]) {
        const store = policy.stores[source.store];
        expect(store, source.store).toBeDefined();
        for (const url of [source.url, ...(source.alternatives ?? [])]) {
          const parsed = new URL(url);
          expect(parsed.protocol).toBe('https:');
          expect(store.hosts, url).toContain(parsed.hostname);
          expect(store.productPaths.some((pattern) => new RegExp(pattern).test(parsed.pathname)), url).toBe(true);
        }
      }
    }
  });

  it('cada tienda tiene límite de páginas, pausa, fecha de revisión de sus reglas y base de uso', () => {
    for (const [id, store] of Object.entries(policy.stores)) {
      expect(store.maxPagesPerRun, id).toBeLessThanOrEqual(10);
      expect(store.minIntervalMs, id).toBeGreaterThanOrEqual(5000);
      expect(store.basis, id).toBeTruthy();
      // Solo se captura en una tienda con sus reglas revisadas.
      if (!store.paused) expect(store.robotsReviewed, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe('una sola captura a la vez', () => {
  it('la segunda corrida no parte mientras la primera sigue; un candado abandonado se reemplaza', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'captura-'));
    const lock = path.join(dir, 'captura.lock');
    try {
      const start = 5_000_000;
      expect(await acquireLock(lock, { now: () => start, pid: 111, isAlive: () => true })).toBe(true);
      expect(JSON.parse(await readFile(lock, 'utf8')).pid).toBe(111);
      // Otra corrida, con la primera viva: no parte.
      expect(await acquireLock(lock, { now: () => start + 1000, pid: 222, isAlive: () => true })).toBe(false);
      // El proceso de la primera ya no existe: el candado se reemplaza.
      expect(await acquireLock(lock, { now: () => start + 2000, pid: 222, isAlive: () => false })).toBe(true);
      // Un candado muy viejo también.
      expect(await acquireLock(lock, { now: () => start + 2000 + LOCK_STALE_MS + 1, pid: 333, isAlive: () => true })).toBe(true);
      await releaseLock(lock);
      expect(await acquireLock(lock, { now: () => start, pid: 444, isAlive: () => true })).toBe(true);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe('la página nunca dispara una captura', () => {
  it('ni la página ni las funciones del servidor conocen a Firecrawl: solo leen la revisión guardada', async () => {
    const root = path.resolve(import.meta.dirname, '..');
    const files: string[] = [];
    for (const dir of ['src', 'api']) {
      for (const name of await readdir(path.join(root, dir), { recursive: true })) {
        if (/\.(ts|tsx|js|json)$/.test(name) && !name.endsWith('precios.json')) files.push(path.join(root, dir, name));
      }
    }
    expect(files.length).toBeGreaterThan(20);
    for (const file of files) {
      const text = await readFile(file, 'utf8');
      expect(/firecrawl/i.test(text), `${path.relative(root, file)} no debe llamar a Firecrawl`).toBe(false);
    }
  });

  it('el script de investigación tiene tope de gasto y borra las páginas completas', async () => {
    const text = await readFile(path.resolve(import.meta.dirname, '../scripts/research.mjs'), 'utf8');
    expect(text).toContain('RESEARCH_MAX_CREDITS');
    expect(text).toContain('RAW_KEEP_DAYS = 7');
    expect(text).toContain("--purge");
  });
});
