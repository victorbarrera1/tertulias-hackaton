# Dónde Conviene

**Diga o escriba qué quiere comprar. Javiera, una asistente con voz chilena, le muestra en qué tienda
conocida cuesta menos y la acompaña hasta la tienda. Usted decide y paga, en la tienda.**

Proyecto del equipo «hola mundo» para la Hackathon Tertulias 2026, «Aprender sin barreras» (Santiago
de Chile, 2 y 3 de diciembre de 2026). Eje 01: personas mayores. El nombre «Dónde Conviene» es
provisorio: se cambia en `src/data/index.ts`.

- **Para quién:** una persona de 60 años o más que ya usa internet, pero no compra en línea, o compra
  pidiendo ayuda a su familia.
- **Qué hace:** compara el precio de un producto entre tiendas conocidas, muestra como máximo 3
  opciones y explica en una frase por qué conviene la primera. Después lleva a la página de la tienda.
- **Principios:** la asistente sugiere y la persona decide. La página no cobra, no ve tarjetas y no
  pide datos personales. Si no tiene un dato, lo dice: nunca inventa un precio.

## Estado al 3 de diciembre de 2026, 00:45

| | |
|---|---|
| **Funciona** | La portada de un botón, buscar escribiendo, comparar 5 productos con 14 precios reales, el resumen de costos, el enlace a la tienda, la guía para comprar que se retoma al volver, la tienda de prueba con pago aprobado, rechazado y pendiente, el consentimiento, la página «Privacidad», la hoja de prueba, los audios fijos con la voz de Javiera y la conversación con Javiera por escrito. |
| **Sin comprobar** | La conversación con Javiera usando el micrófono. El entorno de desarrollo no tiene micrófono. Hay que probarla en un celular y en un notebook. |
| **Limitaciones** | Los precios son de una revisión guardada, no en vivo. El despacho no está: cada tienda lo calcula según la comuna. |
| **Falta** | Probar con personas mayores. Publicar esta versión. El total con despacho. Mercado Libre. Lector de pantalla real. |

**Sitio publicado:** <https://tertulias-hackaton.vercel.app>. La versión publicada el 3 de diciembre a
las 01:35 todavía tiene pantallas con listas y con desplazamiento. El rediseño de «una sola cosa por
pantalla» está en la rama y falta publicarlo.

## Cómo correrlo

Necesita Node.js 20.19 o más nuevo (o 22.12 o más nuevo). Revise con `node -v`.

```bash
npm install
```

```bash
npm run dev
```

Abra `http://localhost:5173`. Use ese puerto: el agente de voz solo acepta conexiones desde
`localhost:5173`, `localhost:4173` y el sitio publicado.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre la app para desarrollar. |
| `npm run build` | Revisa los tipos y compila la app en la carpeta `dist`. |
| `npx vite preview` | Sirve la app ya compilada en `http://localhost:4173`. Es el respaldo sin internet. |
| `npm test` | Corre las 164 pruebas unitarias (Vitest). |
| `npm run test:e2e` | Corre las 12 pruebas de punta a punta (Playwright, en vertical y horizontal, desde 320 px). |
| `npm run prices` | Captura de nuevo los precios con Firecrawl. Necesita `FIRECRAWL_API_KEY`. |
| `npm run audio` | Genera los audios fijos con ElevenLabs. Necesita `ELEVENLABS_API_KEY`. |

### Claves

Las claves van solo en el archivo `.env`, que no entra a git. Copie `.env.example` como `.env`.
Nunca las pegue en el código ni en un chat. Ninguna lleva el prefijo `VITE_`.

| Variable | Para qué |
|---|---|
| `ELEVENLABS_API_KEY` | La voz. La usan `npm run audio` y la función `/api/permiso-voz`. |
| `ELEVENLABS_AGENT_ID` | El agente «Javiera». Ver `docs/agente-elevenlabs.md`. |
| `ELEVENLABS_VOICE_ID` | La voz de los audios fijos: Javiera, `uQKt669VHGzAA4LAJAaT`. |
| `FIRECRAWL_API_KEY` | La captura de precios. |

Sin claves, la app funciona igual por escrito. Solo Javiera necesita las dos primeras.

## Cómo funciona

1. **La foto de precios.** `npm run prices` visita una vez cada página de producto de
   `scripts/price-sources.json` y escribe `src/data/precios.json`. Guarda solo el nombre, el precio,
   el enlace y la hora. Usa el precio para cualquier medio de pago, nunca el precio con la tarjeta de
   la tienda. Si una página no responde o no tiene stock, queda fuera y el script lo informa.
2. **La comparación.** `src/lib/compare.ts` ordena las ofertas, muestra 3 como máximo y escribe la
   frase que enseña. Todo se calcula con código.
3. **Javiera.** Es un agente de ElevenLabs. Solo puede usar 5 herramientas de esta página
   (`src/lib/voiceTools.ts`): buscar, comparar, ver el detalle, leer el resumen y cambiar de pantalla.
   **No existe ninguna herramienta de pago.** Las respuestas de las herramientas no llevan enlaces: la
   asistente no puede dictar una dirección web.
4. **El permiso de voz.** El navegador no conoce la clave. Pide un permiso temporal a
   `api/permiso-voz.js`, que corre en el servidor.
5. **El respaldo.** Si Javiera falla, la página lo dice y todo sigue funcionando por escrito. Los
   textos fijos tienen audio ya generado; los demás los lee la voz del navegador.

## La compra continúa después del enlace

**Quién mueve la plata:** la persona le paga al vendedor, en la página oficial de la tienda, con un medio
que ella ya tiene. Esta página no recibe fondos, no emite gift cards, no maneja recargas y no guarda
tarjetas.

- **«Guíeme para comprar»** (`src/components/PurchaseGuide.tsx`, `src/lib/guide.ts`): da un paso a la
  vez: antes de abrir la tienda, carro, despacho y pago. Explica cómo volver a esta pestaña. El
  producto, la tienda y el paso quedan guardados en el aparato, así que la guía se retoma al volver
  o al recargar.
- **Esta página no ve la pantalla de la tienda.** Por eso pregunta «¿En qué parte quedó?» y la
  persona responde. La guía es general y tiene fecha de revisión: no es la guía de una tienda en
  particular.
- **En el pago, el micrófono queda apagado.** La conversación con Javiera termina sola: los datos de
  pago se escriben únicamente en la página oficial. Después la persona puede volver a activarla.
- **Después del pago** la persona elige «Vi la confirmación», «Quedó pendiente» o «Necesito ayuda».
  Se anota como «la persona informó que…». Nunca como «pedido confirmado por la tienda».
- **Tienda de prueba del equipo** (`src/components/TestStore.tsx`): un artículo, despacho o retiro,
  total y un pago de prueba rotulado, sin dinero real y sin escribir ningún dato. Se puede ensayar un
  pago aprobado, uno rechazado y uno pendiente, y dejar la compra antes de autorizar. No usa Webpay.
  Que funcione aquí no acredita una integración con ninguna tienda real.
- **Tres medidas separadas**, en la hoja del equipo: el clic hacia la tienda, lo que la persona
  informa y la confirmación de la tienda. La tercera solo existe en la tienda de prueba.

## Cómo se cuidan los datos

Diseñado según la Ley 21.719 de protección de datos personales, que rige desde el 15 de octubre de
2027; hoy rige la Ley 19.628. No es una certificación. El detalle
está en `docs/proteccion-de-datos.md` y en la página «Privacidad» de la app.

- **No se pide ningún dato personal.** No hay cuentas, formularios, publicidad ni seguimiento.
- **El micrófono parte apagado.** La portada es un círculo grande con el micrófono y «Toque para
  hablar», como la pantalla para personas mayores de Remedio Seguro. El aviso sobre la voz está
  escrito junto al micrófono. El micrófono solo se enciende cuando la persona lo toca y el navegador
  le da permiso.
- **Nada viaja a ElevenLabs antes del consentimiento.** El código de la asistente ni siquiera se
  carga antes. Una prueba automática lo comprueba.
- **La voz no se graba.** El agente guarda la conversación escrita 1 día.
- **La conversación en pantalla oculta** un RUT, un teléfono, una tarjeta o un correo, si la persona
  los dice. Se borra al cerrar la página.
- **En el aparato** queda solo la hoja de prueba, sin nombres, y dónde va la compra guiada (producto, tienda y paso). El botón
  «Borrar mis datos» lo limpia.
- **Las claves** viven solo en el servidor.

## De dónde salen los precios y qué reglas se siguen

- Solo tiendas cuyo `robots.txt` permite leer páginas de producto: **Falabella, Paris y Sodimac**.
  Quedan fuera Ripley, Lider y Hites. Mercado Libre solo se puede usar por su API oficial, que todavía
  no está conectada.
- Nunca se salta un bloqueo, un captcha ni un límite de visitas. El script usa el modo básico de
  Firecrawl y espera 7 segundos entre visitas.
- No se copian fotos, descripciones ni opiniones.
- Cada precio muestra la tienda, el enlace y la hora. La página dice «entre las tiendas revisadas»,
  nunca «el más barato de Chile».
- Los términos de uso de las tiendas reservan sus datos. Para un producto real, el camino son los
  programas de afiliados y los acuerdos. **No tenemos alianzas con ninguna tienda.** El detalle está
  en `docs/investigacion-viabilidad.md`.

Para agregar el despacho a mano: escriba el costo en el campo `shipping` de cada oferta en
`src/data/precios.json` y agregue arriba `"shippingNote"` con la comuna y la fecha. La página pasa a
mostrar el total y a ordenar por él.

## Accesibilidad

WCAG 2.2 es la referencia. No es una certificación.

- Texto base de 20 px, interlineado de 1,5 y títulos de 28 px o más. Una prueba impide letras más chicas.
- Contraste de 4,5:1 o más. `tests/palette.test.ts` comprueba cada par de colores.
- Botones de 56 px de alto o más, con texto.
- **Ninguna pantalla se desliza.** Cada vista cabe entera en un celular, desde 320 × 568. Una prueba
  recorre todo el camino en tres tamaños y lo comprueba. Con zoom o letra grande sí se puede
  deslizar, para no perder contenido. La única excepción es la hoja de prueba del equipo.
- Una sola cosa por pantalla: una pregunta grande, una tarjeta y uno o dos botones grandes. Las
  opciones de precio se ven de a una. No hay cabecera, menú, listas de productos ni tablas.
- Sin límites de tiempo. El reloj de la hoja de prueba solo mide: no corta ni apura.
- El color nunca es la única señal: la primera opción lleva borde grueso y el texto «Opción 1».
- El estado del micrófono se ve siempre, con texto.
- Lo que dice Javiera queda escrito en pantalla. La voz nunca reemplaza al texto.
- Todo funciona con teclado y el foco se ve sobre cualquier fondo. Una prueba hace el recorrido
  completo solo con el teclado.
- Los diálogos son accesibles: el foco entra, no sale y vuelve.
- Se respeta `prefers-reduced-motion`. Funciona a 320 px de ancho y con zoom al 200%.
- **No se probó** con VoiceOver, TalkBack ni NVDA.

## Cómo se mide el beneficio

La hipótesis y la meta están en `docs/investigacion-hackatones.md`. La página trae una hoja de prueba
(abra la página con `?equipo` al final de la dirección y toque «Hoja de prueba (equipo)»). Por cada intento anota el tiempo, las veces que la persona
pidió ayuda y si llegó a la tienda. No anota nombres: solo un rango de edad. Antes de empezar se pide
el consentimiento de la persona. La guía está en `docs/demo.md`.

## Uso de IA y herramientas

Lo declaramos, como piden las reglas del evento.

| Herramienta | Para qué se usó | Límites |
|---|---|---|
| **Claude Code** | Escribió el código, las pruebas y estos documentos, con las instrucciones del equipo. | El equipo debe leer y probar todo. |
| **ElevenLabs** | La voz chilena «Javiera»: los audios fijos y la conversación. | Cuesta por minuto. La voz viaja a Estados Unidos mientras se habla. |
| **Gemini (Google)** | Escribe las respuestas de Javiera. | Solo usa los datos que le entregan las 5 herramientas. |
| **Firecrawl** | Capturó los precios y buscó las fuentes de la investigación. | Solo lee lo publicado. Los precios envejecen. |

## Estructura

```
api/permiso-voz.js       función de servidor: permiso temporal para la voz
src/
  App.tsx                pantallas y recorrido
  components/            inicio, comparación, ir a la tienda, privacidad, hoja de prueba, asistente
  data/                  precios.json (foto de precios), ui-texts.json (textos fijos), audios
  lib/                   comparación, buscador, precios en palabras, herramientas de voz, privacidad
scripts/
  capture-prices.mjs     captura de precios con Firecrawl
  price-sources.json     páginas de producto que se visitan
  generate-audio.mjs     audios fijos con ElevenLabs
tests/                   pruebas unitarias (Vitest)
e2e/                     pruebas de punta a punta (Playwright)
docs/                    one pager, pitch, demo, investigación y reglas de datos
public/audio/            MP3 de los textos fijos
```

## Publicar

**Antes de publicar o de subir a GitHub, pida permiso a Víctor.**

En Vercel deben existir dos variables de entorno, en «Production»: `ELEVENLABS_API_KEY` y
`ELEVENLABS_AGENT_ID`. Sin ellas, Javiera no conecta y la página lo avisa.

Antes de publicar, revise que no se suba ninguna clave:

```bash
git ls-files | grep -E "\.env$|research/raw" || echo "OK: sin claves ni contenido crudo"
```

Publicar en Vercel:

```bash
npx vercel@latest --prod
```

Probar el sitio publicado con las pruebas de punta a punta:

```bash
E2E_BASE_URL=https://tertulias-hackaton.vercel.app npm run test:e2e
```

## Documentos

- [`docs/one-pager.md`](docs/one-pager.md): el proyecto en una página.
- [`docs/pitch.md`](docs/pitch.md): guion de 5 minutos.
- [`docs/demo.md`](docs/demo.md): recorrido de la demo, plan B y guía de la prueba con personas.
- [`docs/mensaje-para-fable.md`](docs/mensaje-para-fable.md): el encargo de este producto.
- [`docs/agente-elevenlabs.md`](docs/agente-elevenlabs.md): configuración de Javiera.
- [`docs/proteccion-de-datos.md`](docs/proteccion-de-datos.md): reglas de datos personales.
- [`docs/investigacion-viabilidad.md`](docs/investigacion-viabilidad.md): legalidad, pago y costos.
- [`docs/investigacion-hackatones.md`](docs/investigacion-hackatones.md): hipótesis y datos.
