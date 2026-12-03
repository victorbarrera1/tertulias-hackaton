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
// Reglas (docs/investigacion-viabilidad.md):
//   - Solo tiendas cuyo robots.txt permite leer páginas de producto: Falabella, Paris y Sodimac.
//   - Nunca se saltan bloqueos, captchas ni límites: se usa el modo básico de Firecrawl.
//     Si una página no responde, no tiene stock o no trae precio, se informa y queda fuera.
//     No se inventa nada.
//   - Se guarda el precio para cualquier medio de pago. El precio que exige la tarjeta
//     de la tienda no se usa.
//   - No se copian fotos, descripciones ni reseñas.
//
// La clave FIRECRAWL_API_KEY vive solo en .env. Este script corre en su computador.

import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const API = 'https://api.firecrawl.dev';
const ENDPOINTS = ['/v2/scrape', '/v1/scrape'];
// El plan gratis de Firecrawl acepta 10 visitas por minuto. Con esta pausa no se pasa del límite.
const PAUSE_MS = 7000;
const REQUEST_TIMEOUT_MS = 90_000;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES_FILE = path.join(ROOT, 'scripts', 'price-sources.json');
const OUTPUT_FILE = path.join(ROOT, 'src', 'data', 'precios.json');

const KEY = process.env.FIRECRAWL_API_KEY?.trim();
const DEBUG = process.argv.includes('--debug');
const ONLY = process.argv.find((arg) => arg.startsWith('--only='))?.slice(7) ?? null;
const ONLY_STORE = process.argv.find((arg) => arg.startsWith('--store='))?.slice(8) ?? null;

/** Tiendas permitidas. Una dirección de otra tienda se rechaza. */
const STORES = {
  falabella: { name: 'Falabella', domain: 'falabella.com', hosts: ['www.falabella.com'] },
  paris: { name: 'Paris', domain: 'paris.cl', hosts: ['www.paris.cl'] },
  sodimac: { name: 'Sodimac', domain: 'sodimac.cl', hosts: ['www.sodimac.cl'] },
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function allowed(store, url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && Boolean(STORES[store]?.hosts.includes(parsed.hostname));
  } catch {
    return false;
  }
}

async function scrape(url) {
  let lastError = 'sin respuesta';
  for (const endpoint of ENDPOINTS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
        // proxy "basic": sin evasión de bloqueos. Si la tienda bloquea, la página queda fuera.
        body: JSON.stringify({ url, formats: ['rawHtml'], onlyMainContent: false, proxy: 'basic' }),
        signal: controller.signal,
      });
      if (response.status === 404) {
        lastError = `${endpoint} respondió 404`;
        continue;
      }
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.success) {
        lastError = `${endpoint} respondió ${response.status}: ${body?.error ?? 'error'}`;
        continue;
      }
      const data = body.data ?? {};
      const status = data.metadata?.statusCode;
      if (status && status >= 400) return { error: `la tienda respondió ${status}` };
      return { html: data.rawHtml ?? data.html ?? '' };
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'error de red';
    } finally {
      clearTimeout(timer);
    }
  }
  return { error: lastError };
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

  const sources = JSON.parse(await readFile(SOURCES_FILE, 'utf8'));
  const products = [];
  const problems = [];
  let visits = 0;

  for (const product of sources.products) {
    if (ONLY && product.id !== ONLY) continue;
    const offers = [];
    for (const source of product.sources) {
      if (ONLY_STORE && source.store !== ONLY_STORE) continue;
      // Se usa la primera dirección que sirve. Las alternativas son productos parecidos.
      const candidates = [source.url, ...(source.alternatives ?? [])];
      let saved = false;
      for (const url of candidates) {
        if (!allowed(source.store, url)) {
          problems.push(`${product.id} · ${source.store}: dirección no permitida, se omite.`);
          continue;
        }
        if (visits > 0) await sleep(PAUSE_MS);
        visits += 1;
        const capturedAt = new Date().toISOString();
        const result = await scrape(url);
        if (result.error) {
          problems.push(`${product.id} · ${source.store}: ${result.error}.`);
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
        offers.push({
          id: `${product.id}-${source.store}`,
          store: source.store,
          title: clean(item.name),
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

  if (ONLY || ONLY_STORE) {
    console.log('\nModo de prueba: no se escribió src/data/precios.json.');
    for (const problem of problems) console.log(`  - ${problem}`);
    return;
  }

  const stores = Object.fromEntries(
    Object.entries(STORES).map(([id, store]) => [id, { name: store.name, domain: store.domain }]),
  );
  const output = {
    capturedAt: new Date().toISOString(),
    method:
      'Una visita a cada página de producto, con Firecrawl en modo básico. Se guarda solo nombre, precio, enlace y hora.',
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
