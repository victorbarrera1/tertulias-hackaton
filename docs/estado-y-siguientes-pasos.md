# Estado y siguientes pasos

Nota de traspaso, escrita el 3 de diciembre de 2026 cerca de las 02:30 (hora de Chile), para seguir
el trabajo desde cualquier computador o desde otra sesión de Claude Code. **Si usted es un agente que
empieza aquí sin contexto, lea esto primero.**

## El plazo

Hackathon Tertulias 2026, jueves 3 de diciembre, Universidad Mayor (Manuel Montt 367):

| Hora | Qué pasa |
|---|---|
| 09:00 – 10:00 | Trabajo con mentores: prototipo y one pager |
| 10:10 – 11:00 | El jurado recorre los equipos (mira el prototipo) |
| **11:00** | **Cierre: el one pager debe estar subido a la app de la hackathon** |
| 11:00 – 11:50 | Preparar la presentación para el pitch, por si quedamos |
| 11:50 | Se anuncian los 3 finalistas (elegidos **solo** por el one pager) |
| 12:00 – 12:50 | Pitch de 5 minutos de los finalistas, con preguntas |
| 13:00 | Los ganadores presentan en el evento Tertulias |

Criterios: impacto 30%, accesibilidad y usabilidad 25%, viabilidad 20%, innovación 15%,
presentación 10%. Primer premio: práctica en Falabella.com.

## Qué es el proyecto hoy

**Dónde Conviene** (el nombre puede cambiar: está en `src/data/index.ts`, `APP_NAME`). Una persona
mayor conversa con Javiera (agente de voz de ElevenLabs), ve dónde conviene comprar y, con un «sí»,
compra sin salir de la página, dentro de un **permiso de compras** que pone su familia (mes, máximo
por compra, tiendas, pausa). Las reglas las aplica el código (`src/lib/family.ts`,
`src/lib/familyStore.ts`), no la IA. Pago y pedido son de prueba y están rotulados.

Decisiones tomadas en la noche del 2 al 3 de diciembre:

1. **Se dejó de redirigir a la tienda** como camino principal: al salir de la página, la persona
   perdía a Javiera. Ahora compra en la página. Sin permiso de compras, sigue la guía anterior.
2. **Idea tomada de Remedio Seguro** (Dev3pack): un agente compra solo dentro de reglas que pone la
   familia. Aquí sin cripto. Está declarado en el README como idea previa.
3. **El pago es de prueba.** Webpay Oneclick de Transbank es el camino real, pero su firewall bloqueó
   la prueba desde el servidor. Guardar saldo propio exige la CMF (Ley 20.950): no se hace.
4. **No se construyó algo como App Mayor** (Conecta Mayor UC): ya existe y bajaría la nota de
   innovación. Se tomó su idea de **menú de cuadros grandes de colores** («Ver productos»).
5. **El permiso y los pedidos viven en el aparato** (localStorage). En la demo, la familia y la
   persona usan dos pestañas del mismo navegador.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Sitio publicado | <https://tertulias-hackaton.vercel.app> (`/?demo` crea el permiso de ejemplo, `/?familia` abre la pantalla de la familia, `/?equipo` muestra la hoja de prueba) |
| Repositorio | `victorbarrera1/tertulias-hackaton`, rama `develop` (la principal). Trabajo en `feature/compra-en-familia` y se fusiona a `develop` con avance rápido |
| Proyecto de Vercel | `tertulias-hackaton`, `prj_80wfwBB2FS1JAqnalHll6zlvtCge`, equipo `team_51lvpApEuSCKfAgsm4kp2h75` |
| Agente de ElevenLabs en uso | `agent_4401m8x2f7fmeb18ta2tpvcphm4n` («Javiera - Compra en familia»), con 7 herramientas |
| Agente anterior (respaldo) | `agent_1001m8wbcmprf399fvtaynaxf0q5`: para volver atrás, poner ese valor en `ELEVENLABS_AGENT_ID` en Vercel y publicar |
| Instrucciones de Javiera | `docs/prompt-javiera-compra-en-familia.md` (copiadas tal cual en ElevenLabs) |
| One pager | `docs/one-pager.md` y `docs/entregables/one-pager-donde-conviene.pdf` |

## Cómo publicar

Desde el computador de Víctor, con la cuenta de Vercel:

```bash
npx vercel@latest --prod
```

Desde una sesión de Claude Code en la nube: el entorno «hackaton tertulias» tiene un token de Vercel
guardado como secreto de red (vence el 4 de diciembre). La CLI se corre con un token de relleno, que el
proxy reemplaza: `npx vercel@latest deploy --prod --yes --token proxyinjected0000000000`, con
`.vercel/project.json` = `{"projectId":"prj_80wfwBB2FS1JAqnalHll6zlvtCge","orgId":"team_51lvpApEuSCKfAgsm4kp2h75"}`
(esa carpeta no va a git).

Antes de publicar: `bash scripts/check-secrets.sh`, `npm run build`, `npm test` y `npm run test:e2e`.
Después: `E2E_BASE_URL=https://tertulias-hackaton.vercel.app npm run test:e2e`.

## Pendientes, en orden

1. **Hacer público el repositorio** (solo Víctor puede: GitHub, Settings, Danger Zone, Change
   visibility). El one pager enlaza al repositorio: si sigue privado, el jurado ve un 404. Actualizar
   también la descripción («About») y el sitio web del repositorio.
2. **Decidir el nombre** de la app, si se cambia. Lugares: `APP_NAME` en `src/data/index.ts`,
   `index.html`, `src/lib/family.ts` (mensaje de WhatsApp), `src/lib/guide.ts`, las pruebas que
   buscan «Dónde Conviene», el README, el one pager y el pitch.
3. **Probar con 1 a 3 personas mayores** en la mañana, con la hoja de prueba (`/?equipo`). Pegar el
   resultado, tal cual, en el one pager (sección 3) y regenerar el PDF. Si no hay prueba, reemplazar
   la marca `[PENDIENTE…]` por «La prueba con personas mayores está pendiente».
4. **Subir el one pager antes de las 11:00** (portal del equipo: PDF de 1 a 2 páginas, máximo 20 MB).
   El archivo es `docs/entregables/one-pager-donde-conviene.pdf`: página 1 con el texto y página 2
   con capturas. Para regenerarlo después de cambiar `docs/one-pager.md` o el sitio:
   `node scripts/entregables/capturas.cjs` (capturas nuevas del sitio publicado),
   `python3 scripts/entregables/pagina-1.py` y `node scripts/entregables/pdf.mjs`. En la nube,
   anteponga `CHROMIUM=/opt/pw-browsers/chromium` a los comandos de Node.
5. **Actualizar `docs/pitch.md` y `docs/demo.md`** al flujo nuevo, y armar la presentación de 5
   minutos (problema, solución, demo, impacto, cierre). Plan B de la demo: `/?demo` y escribir en
   vez de hablar, o el botón «Sí, comprar».
6. Opcional: generar los audios fijos de los textos nuevos (`npm run audio`, necesita
   `ELEVENLABS_API_KEY`). Hoy esos textos los lee la voz del navegador.

## Cómo se probó

- 192 pruebas unitarias (`npm test`) y 17 de punta a punta (`npm run test:e2e`), también contra el
  sitio publicado. El CI de GitHub corre todo en cada cambio a `develop`.
- **La compra por voz** se probó en el sitio publicado con un micrófono simulado: «Busco un tostador»,
  «Quiero el de Paris», «Sí, cómprelo» → pedido creado sin salir de la página. Con la estufa
  ($33.980), Javiera dijo que pasa del máximo de Camila y ofreció pedir permiso.
- Si Playwright no encuentra su navegador en una sesión en la nube, use el Chromium instalado con una
  configuración local (no va a git):
  `import base from './playwright.config'; export default { ...base, use: { ...base.use, launchOptions: { executablePath: '/opt/pw-browsers/chromium' } } }`.
