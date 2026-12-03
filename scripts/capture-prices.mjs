// Captura de precios con Firecrawl: crea la «foto de precios» que usa el comparador.
//
// Uso:  npm run prices            (equivale a: node --env-file-if-exists=.env scripts/capture-prices.mjs)
//       npm run prices -- --debug (muestra además lo que encontró en cada página)
//       npm run prices -- --only=hervidor --store=paris   (prueba una parte; no escribe el archivo)
//
// Qué hace:
//   1. Lee la lista de páginas de producto de scripts/price-sources.json.
//   2. Visita cada página UNA vez, de a una y con pausa entre visitas.
//   3. Guarda en src/data/precios.json solo: nombre, precio, enlace y hora de captura.
//
// Reglas (scripts/lib/captura.mjs, scripts/price-policy.json y docs/fuentes-de-precios.md):
//   - Antes de visitar una tienda se lee su robots.txt. Si sus reglas no se pueden verificar, o no
//     permiten leer la ruta, esa tienda queda suspendida en esta corrida.
//   - Hay un máximo de páginas y una pausa mínima por tienda. No corren dos capturas a la vez.
//   - Si la tienda niega el acceso o muestra un captcha, esa tienda queda suspendida: no se prueba
//     otra dirección, otra ruta ni otro proxy. Siempre se usa el modo básico de Firecrawl.
//   - Ante un 429 se respeta Retry-After y se reintenta una sola vez.
//   - Sodimac está en pausa hasta verificar sus reglas: no se visita.
//   - Se guarda el precio para cualquier medio de pago. El precio que exige la tarjeta
//     de la tienda no se usa.
//   - No se copian fotos, descripciones ni reseñas. Si una página no responde, no tiene stock o no
//     trae precio, se informa y queda fuera. No se inventa nada.
//
// Este script solo corre cuando una persona del equipo lo ejecuta. Una pregunta de quien usa la
// página nunca dispara una captura: la página y Javiera leen src/data/precios.json.
//
// La clave FIRECRAWL_API_KEY vive solo en .env. Este script corre en su computador.

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { acquireLock, createCapture, releaseLock } from './lib/captura.mjs';

const API = 'https://api.firecrawl.dev';
const ENDPOINTS = ['/v2/scrape', '/v1/scrape'];
const REQUEST_TIMEOUT_MS = 90_000;
const ROBOTS_TIMEOUT_MS = 20_000;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES_FILE = path.join(ROOT, 'scripts', 'price-sources.json');
const POLICY_FILE = path.join(ROOT, 'scripts', 'price-policy.json');
const OUTPUT_FILE = path.join(ROOT, 'src', 'data', 'precios.json');
/** Candado: evita que corran dos capturas a la vez. No va a git. */
const LOCK_FILE = path.join(ROOT, 'scripts', '.captura.lock');

const KEY = process.env.FIRECRAWL_API_KEY?.trim();
const DEBUG = process.argv.includes('--debug');
const ONLY = process.argv.find((arg) => arg.startsWith('--only='))?.slice(7) ?? null;
const ONLY_STORE = process.argv.find((arg) => arg.startsWith('--store='))?.slice(8) ?? null;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Lee el robots.txt de la tienda. Es el único pedido directo a la tienda, y es para conocer sus reglas. */
async function loadRobots(host) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ROBOTS_TIMEOUT_MS);
  try {
    const response = await fetch(`https://${host}/robots.txt`, {
      headers: { 'User-Agent': 'NietoApp-capturador/0.1 (proyecto estudiantil de prueba)', Accept: 'text/plain' },
      redirect: 'follow',
      signal: controller.signal,
    });
    return { status: response.status, text: await response.text() };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Visita una página con Firecrawl, en modo básico: sin evasión de bloqueos. Devuelve el código con
 * que respondió la tienda (o Firecrawl), el Retry-After si lo hubo y el HTML.
 */
async function scrape(url) {
  let lastError = 'sin respuesta';
  for (const endpoint of ENDPOINTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
        // proxy "basic": sin evasión de bloqueos. Si la tienda bloquea, la tienda queda suspendida.
        body: JSON.stringify({ url, formats: ['rawHtml'], onlyMainContent: false, proxy: 'basic' }),
        signal: controller.signal,
      });
      if (response.status === 404) {
        lastError = `${endpoint} respondió 404`;
        continue;
      }
      // Firecrawl pide bajar el ritmo: se respeta su Retry-After.
      if (response.status === 429) return { status: 429, retryAfter: response.headers.get('retry-after'), html: '' };
      const body = await response.json().catch(() => null);
      const data = body?.data ?? {};
      const status = data.metadata?.statusCode ?? null;
      // La tienda respondió con un código propio (403, 429, 404…): lo decide la compuerta.
      if (status && status >= 400) return { status, retryAfter: null, html: data.rawHtml ?? data.html ?? '' };
      if (!response.ok || !body?.success) {
        lastError = `${endpoint} respondió ${response.status}: ${body?.error ?? 'error'}`;
        continue;
      }
      return { status: status ?? 200, retryAfter: null, html: data.rawHtml ?? data.html ?? '' };
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'error de red';
    } finally {
      clearTimeout(timer);
    }
  }
  return { status: null, error: lastError, html: '' };
}

/** Todos los bloques JSON-LD de la página, ya leídos. */
function jsonLdBlocks(html) {
  const blocks = [];
  const pattern = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  for (const match of html.matchAll(pattern)) {
    try {
      blocks.push(JSON.parse(match[1].trim()));
    } catch {
      // Un bloque dañado se ignora.
    }
  }
  return blocks;
}

function findProducts(node, found = []) {
  if (Array.isArray(node)) {
    for (const item of node) findProducts(item, found);
  } else if (node && typeof node === 'object') {
    const type = node['@type'];
    if (type === 'Product' || (Array.isArray(type) && type.includes('Product'))) found.push(node);
    if (node['@graph']) findProducts(node['@graph'], found);
  }
  return found;
}

function toAmount(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.round(value) : null;
  if (typeof value !== 'string') return null;
  // "19.990", "19990", "19990.00" o "$ 19.990"
  let text = value.replace(/[^\d.,]/g, '');
  if (/^\d{1,3}(\.\d{3})+$/.test(text)) text = text.replace(/\./g, '');
  text = text.replace(',', '.');
  const number = Number(text);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : null;
}

function offersOf(product) {
  return Array.isArray(product.offers) ? product.offers : product.offers ? [product.offers] : [];
}

/** Precios que publica la página en sus datos estructurados (JSON-LD). */
function offerPrices(product) {
  const prices = [];
  for (const offer of offersOf(product)) {
    for (const key of ['price', 'lowPrice']) {
      const amount = toAmount(offer?.[key]);
      if (amount && !prices.includes(amount)) prices.push(amount);
    }
  }
  return prices;
}

/** true si la página dice que no hay stock. */
function outOfStock(product) {
  const offers = offersOf(product);
  return (
    offers.length > 0 &&
    offers.every((offer) => /OutOfStock|SoldOut|Discontinued/i.test(String(offer?.availability ?? '')))
  );
}

/** Nombre del vendedor, solo si la página lo publica en sus datos estructurados. */
function sellerOf(product) {
  for (const offer of offersOf(product)) {
    const name = offer?.seller?.name;
    if (typeof name === 'string' && name.trim() !== '') return clean(name).slice(0, 60);
  }
  return null;
}

/** Costo de despacho, solo si la página lo publica en sus datos estructurados. */
function shippingOf(product) {
  for (const offer of offersOf(product)) {
    const details = Array.isArray(offer?.shippingDetails) ? offer.shippingDetails[0] : offer?.shippingDetails;
    const value = details?.shippingRate?.value;
    if (typeof value === 'number' && value >= 0) return Math.round(value);
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) {
      return Math.round(Number(value));
    }
  }
  return null;
}

/** Precios por tipo (normal, internet, con tarjeta) que traen las páginas de Falabella y Sodimac. */
function typedPrices(html) {
  const found = [];
  const pattern = /\{[^{}]*"price"\s*:\s*\[\s*"([\d.,]+)"\s*\][^{}]*\}/g;
  for (const match of html.matchAll(pattern)) {
    const type = /"type"\s*:\s*"([a-zA-Z]+)"/.exec(match[0])?.[1];
    const amount = toAmount(match[1]);
    if (type && amount && !found.some((item) => item.type === type && item.amount === amount)) {
      found.push({ type, amount });
    }
    if (found.length >= 12) break;
  }
  return found;
}

/**
 * Precio para cualquier medio de pago. Nunca el precio que exige la tarjeta de la tienda.
 * Solo se consideran los precios del propio producto (los de sus datos estructurados):
 * la página también trae precios de otros productos recomendados.
 */
function pickPrice(item, typed, html) {
  const own = offerPrices(item);
  if (own.length === 0) return null;
  const card = typed.filter((entry) => /cmr|card|tarjeta/i.test(entry.type)).map((entry) => entry.amount);
  // En Paris, el precio con Tarjeta Cencosud se muestra seguido del ícono de la tarjeta.
  const withIcon = own.filter((amount) => html.includes(`$${amount.toLocaleString('es-CL')} <svg`));
  let open = own.filter((amount) => !card.includes(amount) && !withIcon.includes(amount));
  // Si hay 3 precios y ninguno quedó marcado, el menor se descarta por precaución: las tiendas
  // publican «normal», «internet» y «con tarjeta», y el menor suele ser el de la tarjeta.
  if (open.length >= 3 && card.length === 0 && withIcon.length === 0) {
    const lowest = Math.min(...open);
    open = open.filter((amount) => amount !== lowest);
  }
  return open.length > 0 ? Math.min(...open) : null;
}

function clean(text) {
  return String(text ?? '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/[^\p{L}\p{N}\s.,+\-/()"'°%]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 110);
}

async function main() {
  if (!KEY) {
    console.error('Falta FIRECRAWL_API_KEY en el archivo .env. No se capturó ningún precio.');
    process.exitCode = 1;
    return;
  }
  if (!(await acquireLock(LOCK_FILE))) {
    console.error('Ya hay una captura en curso (scripts/.captura.lock). No se inició otra.');
    process.exitCode = 1;
    return;
  }
  try {
    await capture();
  } finally {
    await releaseLock(LOCK_FILE);
  }
}

async function capture() {
  const sources = JSON.parse(await readFile(SOURCES_FILE, 'utf8'));
  const policy = JSON.parse(await readFile(POLICY_FILE, 'utf8'));
  const gate = createCapture({ policy, loadRobots, scrape, sleep, log: (line) => console.log(line) });
  const products = [];
  const problems = [];

  for (const [storeId, store] of Object.entries(policy.stores)) {
    if (store.paused) console.log(`⏸ ${store.name}: en pausa, no se visita. Motivo: ${store.pausedReason}`);
    else if (ONLY_STORE && ONLY_STORE !== storeId) continue;
  }

  for (const product of sources.products) {
    if (ONLY && product.id !== ONLY) continue;
    const offers = [];
    for (const source of product.sources) {
      if (ONLY_STORE && source.store !== ONLY_STORE) continue;
      if (gate.isSuspended(source.store)) continue;
      // Se usa la primera dirección que sirve. Las alternativas son productos parecidos, para cuando
      // el primero no tiene stock. Si la tienda bloquea, no se prueba ninguna alternativa.
      const candidates = [source.url, ...(source.alternatives ?? [])];
      let saved = false;
      for (const url of candidates) {
        const capturedAt = new Date().toISOString();
        const result = await gate.visit(source.store, url);
        if (!result.ok) {
          problems.push(`${product.id} · ${source.store}: ${result.reason}.`);
          if (result.suspended) break;
          continue;
        }
        const found = findProducts(jsonLdBlocks(result.html));
        const item = found.find((candidate) => offerPrices(candidate).length > 0);
        const typed = typedPrices(result.html);
        if (DEBUG) {
          console.log(`\n[debug] ${product.id} · ${source.store}`);
          console.log(
            '  JSON-LD:',
            item ? JSON.stringify({ name: item.name, offers: item.offers }).slice(0, 900) : 'sin producto',
          );
          console.log('  precios por tipo:', JSON.stringify(typed));
        }
        if (!item) {
          problems.push(`${product.id} · ${source.store}: la página no trae un precio legible.`);
          continue;
        }
        if (outOfStock(item)) {
          problems.push(`${product.id} · ${source.store}: sin stock (${clean(item.name)}).`);
          continue;
        }
        const price = pickPrice(item, typed, result.html);
        if (!price) {
          problems.push(`${product.id} · ${source.store}: no se pudo distinguir el precio sin tarjeta.`);
          continue;
        }
        const seller = sellerOf(item);
        offers.push({
          id: `${product.id}-${source.store}`,
          store: source.store,
          title: clean(item.name),
          ...(seller ? { seller } : {}),
          price,
          shipping: shippingOf(item),
          url,
          capturedAt,
        });
        console.log(`✓ ${product.id} · ${source.store}: $${price.toLocaleString('es-CL')} · ${clean(item.name)}`);
        saved = true;
        break;
      }
      if (!saved) problems.push(`${product.id} · ${source.store}: QUEDÓ SIN PRECIO.`);
    }
    if (offers.length > 0) {
      products.push({ id: product.id, name: product.name, icon: product.icon, keywords: product.keywords, offers });
    }
  }

  const report = gate.report();
  const visits = Object.values(report).reduce((sum, entry) => sum + entry.visits, 0);
  console.log('\nPor tienda:');
  for (const [storeId, entry] of Object.entries(report)) {
    console.log(`  - ${storeId}: ${entry.visits} visitas${entry.suspended ? ` · suspendida: ${entry.suspended}` : ''}`);
  }

  if (ONLY || ONLY_STORE) {
    console.log('\nModo de prueba: no se escribió src/data/precios.json.');
    for (const problem of problems) console.log(`  - ${problem}`);
    return;
  }

  // Solo las tiendas que quedaron con precios en esta corrida.
  const used = new Set(products.flatMap((product) => product.offers.map((offer) => offer.store)));
  const stores = Object.fromEntries(
    Object.entries(policy.stores)
      .filter(([id]) => used.has(id))
      .map(([id, store]) => [id, { name: store.name, domain: store.domain }]),
  );
  if (products.length === 0) {
    console.error('\nNo quedó ningún precio. No se escribió src/data/precios.json: se conserva la revisión anterior.');
    for (const problem of problems) console.log(`  - ${problem}`);
    process.exitCode = 1;
    return;
  }
  const output = {
    capturedAt: new Date().toISOString(),
    method:
      'Una visita a cada página de producto, con Firecrawl en modo básico, después de leer el robots.txt de la tienda. Se guarda solo nombre, vendedor si se publica, precio, enlace y hora.',
    stores,
    products,
  };
  await writeFile(OUTPUT_FILE, `${JSON.stringify(output, null, 2)}\n`, 'utf8');

  const total = products.reduce((sum, product) => sum + product.offers.length, 0);
  console.log(`\nListo: ${total} precios de ${products.length} productos, en ${visits} visitas.`);
  console.log(`Archivo: ${path.relative(ROOT, OUTPUT_FILE)}`);
  if (problems.length > 0) {
    console.log('\nAvisos:');
    for (const problem of problems) console.log(`  - ${problem}`);
  }
}

await main();
