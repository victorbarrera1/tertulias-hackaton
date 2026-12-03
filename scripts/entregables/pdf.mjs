// Arma docs/entregables/one-pager-donde-conviene.pdf: página 1 (el texto) y página 2 (capturas).
// Uso: python3 scripts/entregables/pagina-1.py && node scripts/entregables/pdf.mjs
// Necesita pdfunite (poppler-utils). En una sesión en la nube, CHROMIUM=/opt/pw-browsers/chromium.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../docs/entregables');
const tmp = mkdtempSync(path.join(tmpdir(), 'one-pager-'));
const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const page = await browser.newPage();
const parts = [];
for (const name of ['pagina-1', 'pagina-2']) {
  await page.goto(`file://${dir}/${name}.html`, { waitUntil: 'networkidle' });
  const out = path.join(tmp, `${name}.pdf`);
  await page.pdf({ path: out, format: 'A4', preferCSSPageSize: true, printBackground: true });
  parts.push(out);
}
await browser.close();
const target = path.join(dir, 'one-pager-donde-conviene.pdf');
execFileSync('pdfunite', [...parts, target]);
console.log(target);
