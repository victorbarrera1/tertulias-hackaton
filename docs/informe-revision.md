# Informe de la revisión del 3 de diciembre de 2026

Revisión de Nieto App sobre el commit `9c9ce42` (rama `feature/compra-en-familia`, igual a `develop`
en ese momento). Los números de línea son de ese commit. Las correcciones están en la misma rama, en
commits locales posteriores, **sin publicar**.

**Cómo se revisó:** lectura del código del pago y de las reglas; las pruebas existentes (205 unitarias
y 17 de punta a punta, todas pasaban); un recorrido en un celular simulado; pruebas nuevas en siete
tamaños de pantalla, con zoom y con la letra ampliada; y dos revisiones aparte, de documentos y de
calidad de código. La configuración del agente de voz se leyó con la API de ElevenLabs.

**Qué no se revisó:** la voz con un micrófono real, un lector de pantalla, y personas mayores usando
la página. El agente de ElevenLabs no se cambió. No se desplegó nada.

**Un aviso:** antes de recibir el encargo de «no efectuar pagos», la revisión corrió una vez las
pruebas de punta a punta contra el sitio publicado. Esas pruebas hacían compras con dinero de prueba en
devnet (ver el hallazgo 5). Desde entonces no se hizo ningún pago.

## Hallazgos de gravedad alta

| # | Dónde | Qué pasaba | Cómo se reproduce | Estado |
|---|---|---|---|---|
| 1 | `src/lib/chainPay.ts:29-31`, `src/lib/familyStore.ts:228-230`, `src/components/PurchaseScreen.tsx:163-172` | Una demora, una caída o un error del servidor de pago terminaba en un pedido local que la pantalla llamaba «Listo, quedó comprado» y «Pagado: $X», con plazo de entrega. Si el servidor había pagado y la respuesta se perdía, quedaba un pago sin registro en la app | Cortar la red justo después de «Sí, comprar» | **Corregido.** Cuatro estados: confirmado, rechazado, sin confirmar y simulado. La pantalla, Javiera y la familia usan las mismas palabras (`PAYMENT_WORDS`). Nunca «comprado», «pagado» ni una fecha de entrega |
| 2 | `api/pagar.js:39-47`, `:69-91` | El servidor pagaba cualquier oferta del catálogo a quien le mandara un pedido: sin cabecera `Origin` pasaba, el `quoteId` lo inventaba la página, no conocía las reglas de la familia y el mismo pedido se podía pagar varias veces | `curl -X POST …/api/pagar` con un `productId` y un `offerId` válidos | **Corregido.** El servidor no firma por defecto (`PAGO_DEVNET`). Encendido, exige una cotización firmada por él, vigente, de la misma sesión, con confirmación explícita, y mira la cadena antes de firmar. Exige `Origin`. Límite por dirección |
| 3 | `src/lib/familyStore.ts:224-231`, `src/App.tsx:301-307` | Dos pagos por una sola compra: si Javiera pagaba y la persona tocaba «Sí, comprar», el botón recibía «usada», creaba otra propuesta y el toque siguiente pagaba de nuevo | Decir «sí» a Javiera y tocar el botón dos veces mientras paga | **Corregido.** Un pago en curso por propuesta y por oferta: el segundo «sí» espera el mismo resultado. La página ya no crea otra propuesta sola |
| 4 | `README.md:45-47`, `:113-123`, `docs/one-pager.md:38-40`, `src/components/FamilyScreen.tsx:116-120` | Los textos decían que las reglas de la familia viven en la cadena y que «nadie más que usted las puede cambiar». En la demo viven en `localStorage`; la cadena tiene un solo permiso de demostración, compartido, con otros topes | Poner un máximo de $20.000 en `/?familia` y comparar con `src/data/cadena.json` | **Corregido** en la pantalla y en los documentos. La pantalla de la familia se presenta como «familia de ejemplo en este aparato» |
| 5 | `e2e/*.spec.ts`, `playwright.config.ts:8-9` | Las pruebas de punta a punta pagaban de verdad en devnet cuando corrían contra el sitio publicado o con la clave del agente en `.env`. Pocas corridas podían vaciar el saldo de prueba del permiso compartido | `E2E_BASE_URL=https://… npm run test:e2e` | **Corregido.** Todas las pruebas responden ellas mismas `/api/pagar` |
| 6 | `src/lib/familyStore.ts:70-76`, `:147`, `:179` | Con el almacenamiento del navegador bloqueado o lleno, «La quiero» no hacía nada: cada lectura borraba el permiso que estaba en memoria | Chrome con «bloquear todas las cookies» | **Corregido.** Sin almacenamiento, vale lo que hay en la memoria de la pestaña |
| 7 | `src/App.tsx:100`, `:112`, `src/lib/storage.ts:103-107` | Un aparato que usó la versión anterior abría en la guía antigua, que manda a la página de la tienda | Guardar una guía con `step: 'carro'` en `comparador-voz:v1` y recargar | **Corregido.** La página abre siempre en la portada |
| 8 | `docs/one-pager.md:56`, `docs/pitch.md:99`, `:136`, PDF del one pager | «Probar con más personas mayores» y «decir cuántas personas» daban a entender que ya se había probado | Leer el punto 7 del one pager | **Corregido**, también en el PDF |
| 9 | `src/styles.css:2246-2285` | Con la barra de Javiera activa, la pantalla ocultaba el nombre del producto, el aviso de prueba, el título del resultado y, en teléfonos bajos, el aviso de error del pago. Lo esencial quedaba solo en audio | Conversar con Javiera y llegar a «¿Lo compro?» en 320 × 568 | **Corregido** en el CSS. **No verificado con voz real** |

## Hallazgos de gravedad media

| # | Dónde | Qué pasaba | Estado |
|---|---|---|---|
| 10 | `src/lib/voiceTools.ts:211-222`, `:285-287`, `src/App.tsx:428-437` | Las respuestas de las herramientas y los avisos de pantalla llevaban a ElevenLabs y a Google el nombre de quien puso el permiso | **Corregido.** Dicen «su familiar». Una prueba lo comprueba |
| 11 | `src/components/Home.tsx:150-166`, `docs/proteccion-de-datos.md` (sección 3) | El micrófono se pedía con un toque, sin un aviso de quién procesa la voz; la mención a ElevenLabs estaba solo en «Privacidad» | **Corregido.** Pantalla «Antes de conversar», con «Aceptar y conversar». Los plazos salen de la configuración verificada |
| 12 | `src/components/Home.tsx:168-197` | La portada tenía tres botones grandes, una conversación de ejemplo que decía «quedó comprado», y un enlace «Familia» sin ninguna barrera | **Corregido.** Un botón principal, «Escribir» y el cuadro «Ver productos». La familia entra por `/?familia` |
| 13 | `src/components/Privacy.tsx:32`, `:59`, `:89`, `docs/proteccion-de-datos.md` | «Privacidad» describía el producto anterior («usted paga en la tienda») y no decía qué queda público ni qué borra el botón | **Corregido.** Seis páginas cortas y un documento nuevo, con la lista para revisión jurídica |
| 14 | `src/lib/voiceTools.ts:43`, `src/lib/compare.ts:82`, `:112`, `src/components/OfferScreen.tsx:35` | La página y Javiera decían «el despacho lo calcula la tienda» y después cobraban $3.990 como si fuera de la tienda | **Corregido.** «Falta confirmar el despacho» y «despacho de prueba, que no es la tarifa de la tienda» |
| 15 | `scripts/capture-prices.mjs` | El script no leía `robots.txt`, no tenía límites por tienda, probaba la dirección alternativa después de un bloqueo y no respetaba `Retry-After`. Dos corridas podían solaparse | **Corregido** (`scripts/lib/captura.mjs`), con pruebas sin red. Sodimac en pausa |
| 16 | `scripts/research.mjs` | Sin tope de gasto. Las páginas completas quedaban guardadas sin plazo | **Corregido.** Tope de créditos y de consultas; borrado a los 7 días y `--purge` |
| 17 | `src/lib/voiceTools.ts:295-306` | Se podía pedir permiso a la familia por una pausa o por una tienda no permitida, que la aprobación no levanta. Javiera decía «aprobó» y la compra seguía rechazada | **Corregido** en `requestPermission` |
| 18 | `src/lib/familyStore.ts:271-273` | Una aprobación vencida (24 horas) se seguía mostrando como aprobada | **Corregido** (`latestRequest`) |
| 19 | `src/App.tsx:301-307` | Después de un rechazo, el aviso se borraba solo y el botón volvía a pagar | **Corregido.** El motivo queda a la vista y hay que tocar «Pedir de nuevo» |
| 20 | `src/styles.css` (barra de arriba, tarjeta del precio, filas de la familia) | Con la letra del navegador al doble, en un celular, cuatro pantallas se deslizaban hacia el lado | **Corregido**, con una prueba que abre un navegador con la letra al doble |
| 21 | `README.md:142-143`, `docs/one-pager.md:46-47` | El cargo por servicio de $990 se contaba como si la demo ya lo cobrara | **Corregido:** está en futuro y dice que la demo no lo suma |
| 22 | `docs/one-pager.md:48`, `README.md:144` | Comisión de afiliado «4 % a 15 %». Las fuentes del repositorio dicen 2,2 % (Paris) a 15 % (Falabella) | **Corregido** |
| 23 | `docs/agente-elevenlabs.md:8`, `:17`, `docs/estado-y-siguientes-pasos.md:52` | «7 herramientas», «dos herramientas más»: son 8 | **Corregido** |

## Hallazgos de gravedad baja, corregidos

- `src/components/PurchaseScreen.tsx:98`, `:132-137`: mientras se pedía el pago no había aviso para el
  lector de pantalla y los botones deshabilitados se veían iguales.
- `src/styles.css:2111`: el enlace «Escuchar» medía menos que un botón fácil de tocar.
- `src/components/FamilyScreen.tsx:269-280`: el aviso «¿Seguro?» quedaba abierto después de borrar.
- `src/lib/family.ts:24`, `:35`, `:202`: `TEST_CARD`, `familyPhone` y `normalizePhone` no se usaban.
- `package.json:6`: la descripción era la del producto anterior.
- `README.md:186`: pedía Node 20; `package.json` pide Node 22.

## Pendientes: no se corrigieron en esta pasada

| # | Dónde | Qué es | Por qué quedó |
|---|---|---|---|
| P1 | `src/components/PurchaseGuide.tsx`, `TestStore.tsx`, `src/lib/guide.ts`, `tests/guia.test.ts`, y sus ramas en `src/App.tsx` | Código muerto de la guía antigua. Ya no se alcanza desde el recorrido | Borrarlo toca muchas líneas de `App.tsx`; conviene hacerlo en un commit aparte, con calma |
| P2 | `src/styles.css` | Unas 115 clases de versiones anteriores sin uso | Igual que P1 |
| P3 | `src/App.tsx:95`, `src/lib/useSpeech.ts:24` | La lectura automática (`voiceAuto`) no tiene interruptor: `useAutoSpeak` nunca habla. La persona oye el texto solo con «Escuchar» o con Javiera | Decisión de producto: volver a poner el interruptor o borrarla |
| P4 | `src/lib/familyStore.ts`, `src/App.tsx:59`, `:278` | «Borrar el permiso» no se sostiene: al recargar vuelve la familia de ejemplo, sin operaciones | Es una demostración: está documentado en `docs/proteccion-de-datos.md` |
| P5 | `api/pagar.js` | Entre varias copias del servidor no se puede garantizar que una operación se pague una sola vez | Pide una base de datos o cambiar el programa de la cadena. Por eso la firma queda apagada |
| P6 | `/?familia` | Cualquiera con el aparato abre la pantalla de la familia y aprueba su propio pedido | Pide cuentas: ver `docs/estado-y-siguientes-pasos.md` |
| P7 | `docs/entregables/capturas/`, presentación | Las capturas y la presentación muestran la versión publicada | Se regeneran al publicar la rama |
| P8 | `docs/pitch.md:27-28` | La cifra del INE «desde 2028» no tiene fuente en el repositorio. La de «2070» se quitó del one pager | Hay que agregar la fuente o quitarla |
| P9 | Agente en ElevenLabs | El prompt y el saludo nuevos no están aplicados | Se aplican al publicar: ver `docs/agente-elevenlabs.md` |

## Pruebas después de la corrección

- `npm run build`: pasa.
- `npm test`: 250 pruebas unitarias, todas pasan. Ninguna sale a la red.
- `npm run test:e2e`: 26 pruebas de punta a punta, todas pasan, en local. Ninguna pide un pago.
- `bash scripts/check-secrets.sh`: sin claves en el repositorio.
- Recorrido a mano en un celular simulado (375 × 812): portada, aviso, opción, «¿Lo compro?»,
  «Simulación lista» y pantalla de la familia.
