# Estado y siguientes pasos

## Corrección del 3 de diciembre, 11:00: en la rama, sin publicar

**Si usted es un agente o una persona que retoma el trabajo, lea esto primero.** Lo de más abajo es
la nota anterior, de la madrugada, y describe el sitio publicado.

| | |
|---|---|
| Rama | `feature/compra-en-familia`, con commits **locales** posteriores a `9c9ce42`. No se subió nada a GitHub y no se desplegó nada |
| Sitio publicado | Sigue con `9c9ce42`: tres botones en la portada, «Listo, quedó comprado» y pago en devnet en cada compra |
| Pruebas de la rama | 248 unitarias y 26 de punta a punta, todas pasan en local. Compila. Sin claves en el repositorio |
| Informe | [`docs/informe-revision.md`](informe-revision.md): cada hallazgo, con archivo y línea, y qué se corrigió |

**Qué cambió en la rama, en una frase cada cosa:**

1. El pago dice lo que pasó: registrado, rechazado, sin confirmar o simulación. Nunca «comprado»,
   «pagado» ni una fecha de entrega. Una respuesta perdida no cobra dos veces.
2. El servidor no firma pagos por defecto (`PAGO_DEVNET`): cada operación es una simulación en el
   aparato. La pantalla de la familia se presenta como «familia de ejemplo en este aparato».
3. La portada tiene un solo botón, «Conversar con Javiera», y «Escribir». Antes del micrófono hay un
   aviso con «Aceptar y conversar».
4. «Privacidad» y `docs/proteccion-de-datos.md` dicen qué queda en el aparato, qué reciben los
   proveedores y qué queda público. A la voz no le llegan nombres.
5. La captura de precios lee `robots.txt`, tiene límites por tienda y se detiene ante un bloqueo.
   Sodimac está en pausa. La página dice «el menor precio publicado entre estas opciones».

**Reglas de Víctor para publicar (3 de diciembre):**

1. Trabajar en una rama. No correr `vercel deploy --prod` sin su aprobación.
2. Antes de publicar, probar en el sitio publicado una compra por voz y otra con botones.

**Pasos para publicar la rama, cuando Víctor lo apruebe:**

1. `bash scripts/check-secrets.sh`, `npm run build`, `npm test`, `npm run test:e2e`.
2. Subir la rama y llevar `develop` al mismo commit.
3. Decidir `PAGO_DEVNET` en Vercel. Vacío: toda operación es una simulación (lo recomendado mientras
   el permiso viva en el aparato). `habilitado`: el pago de prueba en devnet, con las comprobaciones de
   `docs/blockchain.md`.
4. Actualizar el agente en ElevenLabs: prompt, saludo y descripción de `confirmPurchase`. Los pasos
   están en `docs/agente-elevenlabs.md`. **Sin esto, Javiera puede decir «Listo, quedó comprado»
   mientras la pantalla dice «Simulación lista».**
5. Publicar una vista previa y probar ahí una compra por voz y otra con botones. Después, producción.
6. Regenerar las capturas (`scripts/entregables/capturas.cjs` busca todavía «Listo, quedó comprado»
   y hay que cambiarlo por «Simulación lista»), el PDF del one pager y la presentación.
7. Cambiar en el one pager las frases que dependen de la versión: «222 pruebas» pasa a «274 pruebas»
   (248 + 26), y «*Pago en Solana devnet:* funciona en el sitio publicado…» pasa a «el pago de prueba
   en Solana devnet existe y está apagado por defecto: cada operación es una simulación en el aparato».

**Qué no se verificó:** la rama por voz con un micrófono real (los botones «Repetir» y «Apagar
micrófono», y la barra de Javiera en un teléfono bajo), un lector de pantalla, y personas mayores.

**Lo siguiente, en orden de valor:**

1. **Cuentas por ID y permiso en un servidor.** Es lo que permite que el servidor compruebe el permiso
   de la familia, que la familia entre con su propia clave y que funcione entre dos teléfonos. Pide un
   almacén persistente (por ejemplo, una base de datos de Vercel Marketplace): el equipo debe crearlo
   y entregar sus variables de entorno. Con ese almacén se cierra también el pago único entre varias
   copias del servidor. No se empezó: el encargo de corrección pidió conservar el modo local.
2. Borrar el código muerto de la guía antigua (P1 y P2 del informe).
3. Decidir la lectura automática (P3 del informe).
4. Revisión jurídica: la lista está en `docs/proteccion-de-datos.md`, sección 8.

---

## Nota anterior (3 de diciembre, 02:30 a 10:00): describe el sitio publicado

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

**Nieto App** (antes «Dónde Conviene»; el nombre está en `src/data/index.ts`, `APP_NAME`). Una persona
mayor conversa con Javiera (agente de voz de ElevenLabs), ve dónde conviene comprar y, con un «sí»,
compra sin salir de la página, dentro de un **permiso de compras** que pone su familia (mes, máximo
por compra, tiendas, pausa). Las reglas las aplica el código (`src/lib/family.ts`,
`src/lib/familyStore.ts`), no la IA. Pago y pedido son de prueba y están rotulados.

Decisiones tomadas en la noche del 2 al 3 de diciembre:

1. **Se dejó de redirigir a la tienda** como camino principal: al salir de la página, la persona
   perdía a Javiera. Ahora compra en la página. Sin permiso de compras, la app crea el de ejemplo; nunca manda a la tienda.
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
| Agente de ElevenLabs en uso | `agent_4401m8x2f7fmeb18ta2tpvcphm4n` («Javiera - Compra en familia»), con 8 herramientas |
| Agente anterior (respaldo) | `agent_1001m8wbcmprf399fvtaynaxf0q5`: para volver atrás, poner ese valor en `ELEVENLABS_AGENT_ID` en Vercel y publicar |
| Instrucciones de Javiera | `docs/prompt-javiera-compra-en-familia.md` (copiadas tal cual en ElevenLabs) |
| One pager | `docs/one-pager.md` y `docs/entregables/one-pager-nieto-app.pdf` |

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

## Pago en Solana: funciona en el sitio publicado

- **Hecho (3 de diciembre, 09:10):** con 10 SOL de devnet, `crear-permiso.mjs` creó el permiso
  [`7cbnqtAAk7ejjyVxDESrWf2jfdTjpbbsXDDKWYU9EqiT`](https://explorer.solana.com/address/7cbnqtAAk7ejjyVxDESrWf2jfdTjpbbsXDDKWYU9EqiT?cluster=devnet) con un depósito de 4.000.000 de pesos de
  prueba (4 SOL, unas 160 compras), $60.000 como máximo por compra y $2.000.000 por hora (lo
  comparten todos los que prueban). Agente: `7Cvj8YA6EAUTJSrnJ4CKsitwr8EXM9LmiBHSmP95aZJ2`.
- **Primer pago real, desde la app** (servidor local con la clave del agente): el hervidor de
  Falabella, $22.980. La transacción salió del permiso a la dirección de Falabella por 0,02298 SOL,
  con 0,000005 SOL de comisión: [comprobante](https://explorer.solana.com/tx/4vejsmxVvV4N1EMsfRixTRMe3MRi1kp617koCbxUSUsa1CgZZZeyopVdoSqckirMci5P697r2bG4iUXZcPxSHPsh?cluster=devnet). La pantalla de la familia mostró «Comprobante en
  Solana».
- **En el sitio publicado (3 de diciembre, 10:00):** Víctor cargó `AGENTE_SOLANA_CLAVE` en Vercel
  (Production, «Sensitive») y volvió a publicar. Una compra en el sitio pagó en la cadena:
  [comprobante](https://explorer.solana.com/tx/2euNsQZ1grQkeD5xiuzJZUHR5ar2S4R9ntYMkx7ThE9rzqQv3xFe5PNH2qik1ymYkhT5tFwg9RrXyHDwmngxTYej?cluster=devnet). La pantalla de la familia muestra «Comprobante en Solana» y el enlace al
  permiso.
- Si la cadena no responde, la compra funciona igual y queda rotulada «Pago de prueba sin comprobante».

## Pendientes, en orden

Hecho: el repositorio es público (3 de diciembre) y la app se llama **Nieto App**. La persona ya nunca
sale de la página: el permiso de ejemplo se crea solo, el permiso se pide y se aprueba en la app, y el
pago va a la cadena, también en el sitio publicado. Los mensajes de
commit no llevan líneas de coautoría de Claude (se quitaron a pedido de Víctor); el uso de Claude
Code sí está declarado en el README y en el one pager, como piden las reglas.

3. **Prueba con personas mayores: no se hizo antes de la entrega** (decisión del 3 de diciembre, por
   tiempo). El one pager, el pitch y la presentación dicen que es lo primero del piloto, con la hoja de
   prueba (`/?equipo`).
4. **Subir el one pager antes de las 11:00** (portal del equipo: PDF de 1 a 2 páginas, máximo 20 MB).
   El archivo es `docs/entregables/one-pager-nieto-app.pdf`: página 1 con el texto y página 2
   con capturas. Para regenerarlo después de cambiar `docs/one-pager.md` o el sitio:
   `node scripts/entregables/capturas.cjs` (capturas nuevas del sitio publicado),
   `python3 scripts/entregables/pagina-1.py` y `node scripts/entregables/pdf.mjs`. En la nube,
   anteponga `CHROMIUM=/opt/pw-browsers/chromium` a los comandos de Node.
5. **Pitch:** el guion está en `docs/pitch.md` y la guía de la demo en `docs/demo.md` (al día con
   Nieto App). La presentación de 13 diapositivas, con notas del orador, está en Claude:
   <https://claude.ai/artifact/3Zn5MxGxzBMQFSsL8UbYoX> (privada: compartirla desde su menú Share con
   el equipo; se descarga como PowerPoint o PDF). La diapositiva 10 debe decir que todavía no se
   probó con personas mayores. Falta ensayar con cronómetro.
6. Opcional: generar los audios fijos de los textos nuevos (`npm run audio`, necesita
   `ELEVENLABS_API_KEY`). Hoy esos textos los lee la voz del navegador.

## Cambios del 3 de diciembre en la mañana

- **Portada nueva** (con las guías de impeccable): en el celular, la misma columna; en el
  computador y la tablet horizontal, dos columnas con una conversación de ejemplo que sale de los
  precios guardados. Letra Atkinson Hyperlegible Next (para baja visión), íconos SVG en vez de emoji
  y sombras suaves. Las 17 pruebas de punta a punta y la auditoría axe siguen pasando.
- **Modelo de negocio** en `docs/modelo-de-negocio.md`: quién paga, la cuenta por persona activa,
  el cobro (cargo por servicio en cada compra), el punto de equilibrio (unas 14.200 compras al mes),
  las fases y la regulación.
- **Voz:** de 3 a 10 conversaciones a la vez en ElevenLabs.

## Cómo se probó

- 205 pruebas unitarias (`npm test`) y 17 de punta a punta (`npm run test:e2e`, incluida la revisión
  de accesibilidad con axe: 0 fallas en 11 pantallas), también contra el
  sitio publicado. El CI de GitHub corre todo en cada cambio a `develop`.
- **La compra por voz** se probó en el sitio publicado con un micrófono simulado: «Busco un tostador»,
  «Quiero el de Paris», «Sí, cómprelo» → pedido creado sin salir de la página. Con la estufa
  ($33.980), Javiera dijo que pasa del máximo de Camila y ofreció pedir permiso.
- **Pedir permiso por voz** (3 de diciembre, 06:06, sitio publicado): «Sí, pídale permiso a mi hija» →
  `askFamilyPermission` → solicitud pendiente en la pantalla de Camila, sin compra. Con Camila
  aprobando en otra pestaña, «Mi hija ya aprobó» y «Sí» terminaron en el pedido DC-5551 (08:15).
- **Pruebas del agente en ElevenLabs**: 6 pruebas, 3 veces cada una, 18 de 18 pasan (detalle en
  `docs/agente-elevenlabs.md`). Para volver a correrlas: panel del agente, pestaña «Tests».
- Si Playwright no encuentra su navegador en una sesión en la nube, use el Chromium instalado con una
  configuración local (no va a git):
  `import base from './playwright.config'; export default { ...base, use: { ...base.use, launchOptions: { executablePath: '/opt/pw-browsers/chromium' } } }`.
