// Investigación de fuentes con Firecrawl.
//
// Uso:  npm run research      (equivale a: node --env-file=.env scripts/research.mjs)
//
// Qué hace:
//   1. Busca en la web alertas y recomendaciones sobre estafas en compras en línea,
//      con foco en fuentes oficiales de Chile.
//   2. Guarda el contenido completo de cada página en research/raw/ (no va a git).
//   3. Guarda un resumen en research/sources.json: título, URL, institución,
//      fecha si aparece y 2 o 3 frases de lo que dice la página.
//
// Límites (para cuidar el gasto y no guardar páginas ajenas más de lo necesario):
//   - Gasto: como máximo RESEARCH_MAX_CREDITS créditos de Firecrawl por corrida (por defecto 40) y
//     RESEARCH_MAX_QUERIES consultas (por defecto 12). Al llegar al tope, el script se detiene.
//   - Páginas completas: research/raw/ guarda cada página a lo más 7 días. Al empezar, el script
//     borra las más antiguas. «npm run research -- --purge» borra todas, sin buscar nada.
//     En research/sources.json quedan solo el título, la dirección y 2 o 3 frases.
//
// La clave FIRECRAWL_API_KEY vive solo en .env. Este script corre en su computador:
// la clave nunca llega al navegador ni al repositorio.
//
// El script no inventa nada: las frases del resumen son frases copiadas de la página.
// Una persona del equipo debe abrir cada fuente antes de marcar un momento como verificado.

import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const API = 'https://api.firecrawl.dev';
const ENDPOINTS = ['/v1/search', '/v2/search'];
const RESULTS_PER_QUERY = 5;
const REQUEST_TIMEOUT_MS = 120_000;
/** Tope de gasto por corrida. Se puede bajar o subir con una variable de entorno. */
const MAX_CREDITS = Number(process.env.RESEARCH_MAX_CREDITS ?? 40);
const MAX_QUERIES = Number(process.env.RESEARCH_MAX_QUERIES ?? 12);
/** Cuánto se guarda una página completa en research/raw/. */
const RAW_KEEP_DAYS = 7;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const RAW_DIR = path.join(ROOT, 'research', 'raw');
const SOURCES_FILE = path.join(ROOT, 'research', 'sources.json');

const KEY = process.env.FIRECRAWL_API_KEY?.trim();

/** Temas de la investigación. Cada consulta pide 5 resultados con su contenido. */
const TOPICS = [
  {
    id: 'sitios-falsos',
    label: 'Sitios falsos en CyberDay o Black Friday',
    queries: [
      'sitios web falsos CyberDay Black Friday estafas recomendaciones SERNAC',
      'Cámara de Comercio de Santiago CyberDay sitios falsos fraude recomendaciones',
    ],
    keywords: ['sitio', 'falso', 'fraudulento', 'cyber', 'oferta', 'url', 'direccion', 'enlace', 'suplanta'],
  },
  {
    id: 'pago-transferencia',
    label: 'Compras en línea con pago por transferencia fuera del sitio',
    queries: ['SERNAC compras por internet redes sociales pago por transferencia estafa recomendaciones'],
    keywords: ['transferencia', 'pago', 'redes sociales', 'vendedor', 'cuenta', 'deposito', 'medio de pago'],
  },
  {
    id: 'paquete-retenido',
    label: 'Estafa del paquete retenido o del cobro de arancel',
    queries: [
      'Correos de Chile alerta estafa paquete retenido pago correo falso phishing',
      'estafa encomienda retenida aduana pago arancel mensaje falso Chile alerta',
    ],
    keywords: ['paquete', 'encomienda', 'retenido', 'aduana', 'arancel', 'envio', 'phishing', 'enlace', 'correo'],
  },
  {
    id: 'falso-ejecutivo',
    label: 'Falso ejecutivo que pide clave o código',
    queries: [
      'falso ejecutivo banco pide clave código SMS estafa recomendaciones CMF',
      'PDI estafa falso ejecutivo llamada clave coordenadas recomendaciones',
    ],
    keywords: ['clave', 'codigo', 'ejecutivo', 'llamada', 'banco', 'sms', 'coordenadas', 'nunca', 'solicita'],
  },
  {
    id: 'premios-falsos',
    label: 'Premios o gift cards falsas',
    queries: ['estafa premio gift card falsa concurso mensaje phishing alerta CSIRT Chile'],
    keywords: ['premio', 'gift card', 'concurso', 'sorteo', 'ganador', 'regalo', 'datos', 'phishing'],
  },
  {
    id: 'compra-segura',
    label: 'Recomendaciones para comprar en internet',
    queries: [
      'recomendaciones para comprar por internet SERNAC consejos compra en línea',
      'ciberconsejos compras en línea CSIRT Gobierno de Chile',
    ],
    keywords: ['recomendacion', 'consejo', 'verifica', 'revisa', 'candado', 'https', 'direccion', 'comprobante'],
  },
  {
    id: 'cifras',
    label: 'Cifras oficiales de fraude o reclamos de comercio electrónico',
    queries: [
      'SERNAC reclamos comercio electrónico cifras CyberDay',
      'personas mayores uso de internet compras en línea Chile cifras encuesta',
    ],
    keywords: ['reclamos', 'por ciento', '%', 'aumento', 'cifras', 'fraude', 'denuncias', 'personas mayores'],
  },
];

/** Instituciones que se consideran fuentes oficiales o directas. */
const INSTITUTIONS = [
  ['sernac.cl', 'SERNAC'],
  ['ccs.cl', 'Cámara de Comercio de Santiago'],
  ['cyber.cl', 'CyberDay (Cámara de Comercio de Santiago)'],
  ['csirt.gob.cl', 'CSIRT de Gobierno'],
  ['anci.gob.cl', 'Agencia Nacional de Ciberseguridad (ANCI)'],
  ['ciberseguridad.gob.cl', 'Ciberseguridad, Gobierno de Chile'],
  ['pdichile.cl', 'PDI'],
  ['cmfchile.cl', 'CMF'],
  ['cmfeduca.cl', 'CMF Educa'],
  ['correos.cl', 'Correos de Chile'],
  ['aduana.cl', 'Servicio Nacional de Aduanas'],
  ['carabineros.cl', 'Carabineros de Chile'],
  ['fiscaliadechile.cl', 'Fiscalía de Chile'],
  ['subtel.gob.cl', 'SUBTEL'],
  ['senama.gob.cl', 'SENAMA'],
  ['chileatiende.gob.cl', 'ChileAtiende'],
  ['ine.gob.cl', 'INE'],
  ['abif.cl', 'Asociación de Bancos (ABIF)'],
  ['bancoestado.cl', 'BancoEstado'],
  ['santander.cl', 'Banco Santander Chile'],
  ['bancochile.cl', 'Banco de Chile'],
  ['bci.cl', 'Bci'],
  ['scotiabank.cl', 'Scotiabank Chile'],
  ['itau.cl', 'Banco Itaú Chile'],
  ['gob.cl', 'Gobierno de Chile'],
];

const MONTHS = {
  enero: '01', febrero: '02', marzo: '03', abril: '04', mayo: '05', junio: '06',
  julio: '07', agosto: '08', septiembre: '09', setiembre: '09', octubre: '10', noviembre: '11', diciembre: '12',
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function institutionOf(url) {
  const host = hostOf(url);
  for (const [domain, name] of INSTITUTIONS) {
    if (host === domain || host.endsWith(`.${domain}`)) return { institution: name, official: true };
  }
  return { institution: host || 'Desconocida', official: false };
}

function plain(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '');
}

/** Quita la sintaxis de Markdown y deja texto corrido. */
function markdownToText(markdown) {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s{0,3}#{1,6}\s+(.*)$/gm, '$1.')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/[*_`>|]/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Elige 2 o 3 frases de la página: las que más hablan del tema. Son frases copiadas. */
function summarize(markdown, description, keywords) {
  const text = markdownToText(markdown ?? '');
  const sentences = text
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡"«])/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length >= 60 && sentence.length <= 320 && sentence.split(' ').length >= 8);

  const scored = sentences
    .map((sentence, index) => {
      const flat = plain(sentence);
      const score = keywords.reduce((sum, keyword) => sum + (flat.includes(plain(keyword)) ? 1 : 0), 0);
      return { sentence, index, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 3)
    .sort((a, b) => a.index - b.index)
    .map((item) => item.sentence);

  if (scored.length >= 2) return scored.join(' ');
  const base = (description ?? '').replace(/\s+/g, ' ').trim();
  return [base, ...scored].filter(Boolean).join(' ') || 'Sin texto legible. Abra la fuente para revisarla.';
}

/** Busca una fecha en los metadatos o en el texto. Devuelve AAAA-MM-DD o null. */
function findDate(item) {
  const meta = item.metadata ?? {};
  const candidates = [
    meta.publishedTime, meta['article:published_time'], meta.published_time, meta.datePublished,
    meta.date, meta['og:updated_time'], meta.modifiedTime, meta['article:modified_time'],
  ];
  for (const candidate of candidates) {
    const value = Array.isArray(candidate) ? candidate[0] : candidate;
    if (typeof value !== 'string') continue;
    const iso = /(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  }
  const text = `${item.title ?? ''} ${item.description ?? ''} ${(item.markdown ?? '').slice(0, 4000)}`;
  const written = /\b(\d{1,2})\s+de\s+([a-záéíóú]+)\s+(?:de\s+|del\s+)?(20\d{2})\b/i.exec(text);
  if (written) {
    const month = MONTHS[plain(written[2])];
    if (month) return `${written[3]}-${month}-${written[1].padStart(2, '0')}`;
  }
  return null;
}

function slug(text) {
  return plain(text).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

async function post(endpoint, body) {
  return fetch(`${API}${endpoint}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
}

/** Lee la lista de resultados, con el formato de la versión 1 o de la versión 2 de la API. */
function readItems(json) {
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json?.data?.web)) return json.data.web;
  if (Array.isArray(json?.web)) return json.web;
  return null;
}

let workingEndpoint = null;

async function search(query) {
  const full = {
    query,
    limit: RESULTS_PER_QUERY,
    lang: 'es',
    country: 'cl',
    scrapeOptions: { formats: ['markdown'], onlyMainContent: true },
  };
  const minimal = { query, limit: RESULTS_PER_QUERY, scrapeOptions: { formats: ['markdown'] } };
  const endpoints = workingEndpoint ? [workingEndpoint] : ENDPOINTS;

  for (const endpoint of endpoints) {
    for (const body of [full, minimal]) {
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        let response;
        try {
          response = await post(endpoint, body);
        } catch (error) {
          if (attempt === 3) throw new Error(`No se pudo conectar con Firecrawl: ${error.message}`);
          await sleep(2000 * attempt);
          continue;
        }

        if (response.status === 401 || response.status === 403) {
          throw new Error('Firecrawl rechazó la clave (401/403). Revise FIRECRAWL_API_KEY en .env.');
        }
        if (response.status === 402) {
          throw new Error('La cuenta de Firecrawl no tiene créditos (402).');
        }
        if (response.status === 429 || response.status >= 500) {
          const wait = Number(response.headers.get('retry-after')) || 5 * attempt;
          if (attempt === 3) throw new Error(`Firecrawl respondió ${response.status} tres veces seguidas.`);
          console.log(`    Firecrawl respondió ${response.status}. Espero ${wait} s y reintento.`);
          await sleep(wait * 1000);
          continue;
        }
        if (response.status === 404) break; // Esta ruta no existe: se prueba la siguiente.
        if (response.status === 400 || response.status === 422) break; // Formato no aceptado: se prueba el cuerpo mínimo.

        if (!response.ok) {
          const detail = (await response.text()).slice(0, 300);
          throw new Error(`Firecrawl respondió ${response.status}: ${detail}`);
        }

        const json = await response.json();
        const items = readItems(json);
        if (items === null) {
          throw new Error(
            'La respuesta de Firecrawl cambió de formato. Revise https://docs.firecrawl.dev y adapte readItems().',
          );
        }
        workingEndpoint = endpoint;
        return { items, credits: typeof json.creditsUsed === 'number' ? json.creditsUsed : null };
      }
    }
  }
  throw new Error(
    'Ninguna ruta de búsqueda de Firecrawl aceptó la consulta (404 o 400). Revise https://docs.firecrawl.dev y adapte el script.',
  );
}

/** Borra las páginas completas guardadas hace más de `days` días. Con 0, las borra todas. */
async function purgeRaw(days) {
  let removed = 0;
  let names = [];
  try {
    names = await readdir(RAW_DIR);
  } catch {
    return 0;
  }
  const limit = Date.now() - days * 24 * 60 * 60 * 1000;
  for (const name of names) {
    const file = path.join(RAW_DIR, name);
    const info = await stat(file).catch(() => null);
    if (info?.isFile() && (days === 0 || info.mtimeMs < limit)) {
      await unlink(file).catch(() => {});
      removed += 1;
    }
  }
  return removed;
}

async function main() {
  if (process.argv.includes('--purge')) {
    console.log(`Páginas completas borradas de research/raw/: ${await purgeRaw(0)}.`);
    return;
  }
  if (!KEY) {
    console.error('Falta FIRECRAWL_API_KEY.');
    console.error('Cree el archivo .env (puede copiar .env.example), escriba su clave y vuelva a correr: npm run research');
    process.exit(1);
  }

  await mkdir(RAW_DIR, { recursive: true });
  const old = await purgeRaw(RAW_KEEP_DAYS);
  if (old > 0) console.log(`Se borraron ${old} páginas completas guardadas hace más de ${RAW_KEEP_DAYS} días.`);

  const byUrl = new Map();
  let stopped = null;
  const failures = [];
  let queries = 0;
  let credits = 0;

  for (const topic of TOPICS) {
    if (stopped) break;
    console.log(`\nTema: ${topic.label}`);
    for (const query of topic.queries) {
      // Tope de gasto: al llegar, no se hacen más consultas.
      if (queries >= MAX_QUERIES) stopped = `se llegó al máximo de ${MAX_QUERIES} consultas por corrida`;
      else if (credits >= MAX_CREDITS) stopped = `se llegó al máximo de ${MAX_CREDITS} créditos por corrida`;
      if (stopped) break;
      queries += 1;
      console.log(`  Busco: ${query}`);
      let result;
      try {
        result = await search(query);
      } catch (error) {
        console.error(`    Falló: ${error.message}`);
        failures.push({ query, error: error.message });
        // Con la clave mala o sin créditos, las demás consultas también van a fallar.
        if (/clave|créditos/.test(error.message)) break;
        continue;
      }
      credits += result.credits ?? 0;

      for (const item of result.items) {
        const url = item.url ?? item.metadata?.sourceURL;
        if (!url || byUrl.has(url)) continue;
        const title = (item.title ?? item.metadata?.title ?? '').toString().replace(/\s+/g, ' ').trim() || url;
        const markdown = typeof item.markdown === 'string' ? item.markdown : '';
        const { institution, official } = institutionOf(url);
        const hash = createHash('sha256').update(url).digest('hex').slice(0, 8);
        const rawName = `${topic.id}--${slug(hostOf(url))}--${hash}.md`;

        await writeFile(
          path.join(RAW_DIR, rawName),
          [
            `# ${title}`,
            '',
            `- URL: ${url}`,
            `- Tema: ${topic.label}`,
            `- Consulta: ${query}`,
            `- Descargado: ${new Date().toISOString()}`,
            '',
            '---',
            '',
            markdown || '(Firecrawl no entregó el contenido de esta página.)',
            '',
          ].join('\n'),
          'utf8',
        );

        byUrl.set(url, {
          id: `${topic.id}-${hash}`,
          topic: topic.id,
          title,
          url,
          institution,
          official,
          date: findDate(item),
          summary: summarize(markdown, item.description ?? item.metadata?.description, topic.keywords),
          query,
          readInFull: markdown.length > 0,
          rawFile: `research/raw/${rawName}`,
        });
        console.log(`    ${official ? '[oficial]' : '[otra]   '} ${institution}: ${title.slice(0, 70)}`);
      }
    }
    if (failures.some((failure) => /clave|créditos/.test(failure.error))) break;
  }

  const fresh = [...byUrl.values()];

  console.log('\n--------------------------------------------');
  console.log(`Consultas hechas: ${queries}. Consultas con error: ${failures.length}.`);
  console.log(`Fuentes encontradas: ${fresh.length} (${fresh.filter((source) => source.official).length} oficiales).`);
  if (credits > 0) console.log(`Créditos de Firecrawl usados: ${credits} (tope: ${MAX_CREDITS}).`);
  if (stopped) console.log(`Se detuvo antes de terminar: ${stopped}.`);

  if (fresh.length === 0) {
    console.error('No se encontró ninguna fuente. No se cambió research/sources.json.');
    process.exit(1);
  }

  // Las fuentes de corridas anteriores no se pierden: los momentos de la app las citan.
  let kept = [];
  try {
    const previous = JSON.parse(await readFile(SOURCES_FILE, 'utf8'));
    if (Array.isArray(previous.sources)) {
      kept = previous.sources.filter((source) => typeof source?.url === 'string' && !byUrl.has(source.url));
    }
  } catch {
    // Primera corrida, o archivo dañado: se empieza de cero.
  }
  if (kept.length > 0) console.log(`Fuentes anteriores que se conservan: ${kept.length}.`);

  const sources = [...fresh, ...kept].sort(
    (a, b) => Number(b.official) - Number(a.official) || a.topic.localeCompare(b.topic),
  );

  await writeFile(
    SOURCES_FILE,
    `${JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        generatedBy: `scripts/research.mjs con Firecrawl (${workingEndpoint})`,
        note: 'Los resúmenes son frases copiadas de cada página. Una persona debe abrir la fuente antes de darla por verificada.',
        topics: TOPICS.map(({ id, label, queries: topicQueries }) => ({ id, label, queries: topicQueries })),
        sources,
      },
      null,
      2,
    )}\n`,
    'utf8',
  );

  console.log('Resumen guardado en research/sources.json');
  console.log(`Contenido completo guardado en research/raw/ (no va a git; se borra a los ${RAW_KEEP_DAYS} días, o ya con: npm run research -- --purge)`);
  if (failures.length > 0) {
    console.log('\nConsultas que fallaron:');
    for (const failure of failures) console.log(`  - ${failure.query}: ${failure.error}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`Error inesperado: ${error.message}`);
  process.exit(1);
});
