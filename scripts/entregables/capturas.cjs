// Saca las capturas del sitio publicado para la página 2 del one pager y la presentación.
// Uso: node scripts/entregables/capturas.cjs   (en la nube: CHROMIUM=/opt/pw-browsers/chromium)
const { chromium } = require('@playwright/test');
const out = process.argv[2] || 'docs/entregables/capturas';
(async () => { const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
 const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'es-CL' });
 await ctx.route(/wa\.me/, r => r.fulfill({ status: 200, body: '' }));
 const p = await ctx.newPage(); const base = 'https://tertulias-hackaton.vercel.app';
 const shot = async (n) => { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/${n}.png` }); };
 await p.goto(base + '/'); await p.evaluate(() => localStorage.clear());
 await p.goto(base + '/?demo', { waitUntil: 'networkidle' }); await shot('1-portada');
 await p.getByRole('button', { name: 'Ver productos' }).click(); await shot('2-cuadros');
 await p.getByRole('button', { name: /Tostador/ }).click(); await shot('3-opcion');
 await p.getByRole('button', { name: 'Ver otra opción' }).click();
 await p.getByRole('button', { name: 'La quiero' }).click(); await shot('4-locompro');
 await p.getByRole('button', { name: 'Sí, comprar' }).click();
 await p.getByRole('heading', { name: /Listo, quedó comprado/ }).waitFor({ timeout: 40000 }); await shot('5-listo');
 await p.goto(base + '/', { waitUntil: 'networkidle' });
 await p.getByRole('button', { name: 'Ver productos' }).click();
 await p.getByRole('button', { name: /Estufa/ }).click();
 await p.getByRole('button', { name: 'La quiero' }).click(); await shot('6-permiso');
 // La persona pide permiso: la solicitud llega a la pantalla de la familia, en la misma app.
 await p.getByRole('button', { name: /Pedirle permiso/ }).click(); await shot('8-esperando');
 await p.goto(base + '/?familia', { waitUntil: 'networkidle' }); await shot('7-familia');
 // La portada en un computador: dos columnas, con la conversación de ejemplo.
 const wide = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, locale: 'es-CL' });
 await wide.goto(base + '/?demo', { waitUntil: 'networkidle' }); await wide.evaluate(() => document.fonts.ready);
 await wide.waitForTimeout(400); await wide.screenshot({ path: `${out}/9-computador.png` });
 await b.close(); })();
