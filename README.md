# Tienda Escuela

**Una tienda en línea de práctica donde personas mayores aprenden a comprar solas y seguras, con un
guía paso a paso y estafas reales de Chile que aparecen por sorpresa mientras compran.**

Proyecto para la Hackathon Tertulias 2026, «Aprender sin barreras» (Santiago de Chile, 2 y 3 de
diciembre de 2026). Eje 01: personas mayores.

- **Para quién:** una persona de más de 65 años que tiene celular, pero hoy le pide a un hijo o a un
  nieto que compre por ella, o compra y cae en tiendas falsas.
- **Qué hace:** la persona compra de punta a punta en una tienda donde nada es real. Mientras
  compra, aparecen avisos por sorpresa. Algunos son trampas y otros son reales. Ella decide qué hacer.
- **Principios:** la app no decide por la persona: la entrena para que decida ella. Ante la duda,
  verificar es una buena respuesta. Quien se equivoca no pierde nada y recibe la explicación al tiro.
  La app nunca dice «esto es seguro».

## Estado al 2 de diciembre de 2026

| | |
|---|---|
| **Funciona** | El recorrido completo, los 9 avisos, el guía, la ayuda, «Mi avance» y el modo llamada. |
| **Está simulado** | La tienda, los productos, los precios, el despacho, la tarjeta, el pago y todos los avisos. |
| **Falta** | Probar con personas mayores. Que una persona revise las 9 fuentes. Generar la voz de ElevenLabs. Probar con un lector de pantalla real. |

El detalle está más abajo, en [Qué funciona](#qué-funciona), [Qué está simulado](#qué-está-simulado)
y [Qué falta](#qué-falta).

## Cómo correrlo

Necesita Node.js 20.19 o más nuevo (o 22.12 o más nuevo). Revise con `node -v`.

```bash
npm install
```

```bash
npm run dev
```

Abra la dirección que muestra la terminal (normalmente `http://localhost:5173`).

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre la app para desarrollar. |
| `npm run build` | Revisa los tipos y compila la app en la carpeta `dist`. |
| `npx vite preview` | Sirve la app ya compilada en `http://localhost:4173`. Es el respaldo sin internet. |
| `npm test` | Corre las 212 pruebas unitarias (Vitest). |
| `npm run test:e2e` | Corre las 9 pruebas de punta a punta (Playwright, en una pantalla de 360 px). |
| `npm run research` | Busca fuentes oficiales con Firecrawl. Necesita `FIRECRAWL_API_KEY`. |
| `npm run audio` | Genera la voz con ElevenLabs. Necesita `ELEVENLABS_API_KEY`. |

Si `npm run test:e2e` dice que falta el navegador, instálelo una vez:

```bash
npx playwright install chromium
```

### Claves

Las claves van solo en un archivo `.env`, que no entra a git. Copie `.env.example` como `.env` y
escriba sus claves ahí. Nunca las pegue en el código ni en un chat.

```
ELEVENLABS_API_KEY=...
ELEVENLABS_VOICE_ID=...   (opcional)
FIRECRAWL_API_KEY=...
```

La app funciona sin ninguna clave. Las claves solo sirven para los dos scripts de Node.

Antes de gastar créditos de ElevenLabs puede ver cuánto se va a enviar:

```bash
npm run audio -- --dry-run
```

Hoy son 46 textos y 4.766 caracteres.

## Qué funciona

- **Recorrido completo.** Consentimiento → menú → compra 1 sin guía → compras 2 y 3 con guía →
  compra 4 sin guía → «Mi avance».
- **La tienda.** 7 pasos: inicio, resultados, producto, carro, despacho, pago y confirmación. Tiene
  8 productos, un buscador que perdona errores («frasada» encuentra la frazada) y 4 categorías.
- **Barra de dirección simulada.** Muestra `tiendaescuela.cl`. Cambia a un dominio inventado cuando
  la persona sigue una tienda copia.
- **9 avisos («momentos»).** 6 trampas y 3 avisos reales, por 5 canales: ventana de oferta, correo,
  WhatsApp, chat y página. La persona elige entre «Seguir», «Esto es sospechoso» o «No estoy seguro».
- **Explicación en la práctica.** ✓ o ✗ con palabras y sin culpar, las señales subrayadas y
  numeradas en el texto, la lista de señales, un resumen, qué hacer y la fuente.
- **El guía.** En las compras 2 y 3: una caja fija abajo con una instrucción corta, que se lee en
  voz alta. El elemento donde tocar lleva borde grueso, flecha y el texto «Toque aquí».
- **Botón «Ayuda».** Siempre visible en la tienda. Muestra y lee qué hacer en el paso actual.
- **«Preguntarle a alguien de confianza».** Abre WhatsApp con un mensaje ya escrito. La persona
  elige el contacto. La app no guarda ningún número. Necesita internet.
- **«Mi avance».** El antes y el después en dos frases, una tabla y el repaso de los avisos.
- **Modo llamada.** «Me están llamando ahora»: 3 preguntas de sí o no y un consejo.
- **Voz.** Primero busca un MP3 ya generado. Si no hay, usa la voz del navegador en español. Si
  tampoco hay, los botones «Escuchar» no aparecen.
- **Pruebas.** 212 pruebas unitarias y 9 de punta a punta. `npm run build` no tiene errores ni
  avisos de TypeScript.

## Qué está simulado

- La tienda, los productos, los precios, el despacho y los números de pedido.
- La persona de los datos de despacho y la «tarjeta de práctica». Vienen escritas y no se pueden
  editar. No se cobra ni se envía nada.
- La barra de dirección. Es un dibujo dentro de la página, no la del navegador.
- Todos los avisos. Los textos, los remitentes y los dominios son inventados. Ninguno nombra una
  marca real. Los patrones sí vienen de alertas oficiales: ver `docs/fuentes.md`.

## Qué falta

1. **Probar con personas mayores.** La medición de antes y después está construida, pero todavía
   no hay datos de personas reales.
2. **Revisar las fuentes.** Los 9 momentos tienen `"verified": false`. Una persona del equipo debe
   abrir cada fuente y firmar en `docs/fuentes.md`.
3. **Generar la voz de ElevenLabs.** El script `scripts/generate-audio.mjs` está listo, pero no se
   ejecutó: no había `ELEVENLABS_API_KEY`. Hoy la app usa la voz del navegador. Para generarla:
   crear `.env` y correr `npm run audio`.
4. **Correr el script de investigación.** `scripts/research.mjs` está listo, pero no se ejecutó: no
   había `FIRECRAWL_API_KEY`. Las 15 fuentes de `research/sources.json` se buscaron con el conector
   de Firecrawl de Claude Code, con las mismas consultas.
5. **Una cifra por confirmar.** La cifra de SENAMA sobre uso intensivo de internet está marcada
   `[PENDIENTE]`: el PDF no se pudo abrir.
6. **Lector de pantalla y celulares reales.** Se probó con teclado y con pruebas automáticas en
   Chromium. No se probó con VoiceOver, TalkBack ni NVDA, ni en un iPhone.
7. **Sin conexión.** La app no llama a ningún servidor, pero si se recarga la página sin internet,
   no abre. El respaldo es correrla en el notebook: ver `docs/demo.md`.
8. **Auditoría externa.** WCAG 2.2 se usó como referencia. No hay una certificación.

## Uso de IA y herramientas

Lo declaramos, como piden las reglas del evento.

| Herramienta | Para qué se usó | Límites |
|---|---|---|
| **Claude Code** | Escribió el código, las pruebas, los textos de los avisos y estos documentos, a partir de las instrucciones del equipo. Un segundo agente revisó la accesibilidad. | El equipo debe leer y probar todo. Los textos de los avisos son inventados. |
| **Firecrawl** | Buscó alertas y recomendaciones en sitios oficiales de Chile. | Solo trae lo que está publicado. Una persona debe abrir cada fuente. |
| **ElevenLabs** | Genera la voz en MP3, una sola vez, desde un script. | Todavía no se generó. La voz nunca reemplaza al texto. |

- **No hay IA en vivo dentro de la app.** El contenido está fijo en archivos JSON que una persona
  puede leer y corregir. Ninguna clave llega al navegador.
- **La app nunca dice «esto es seguro».** Enseña señales. No da veredictos sobre mensajes reales.
- **Nada se inventó como dato.** Cada momento cita una fuente real. Lo que no se pudo confirmar
  está marcado `[PENDIENTE]`.

## Cómo se cuidan los datos

- **No se pide ningún dato personal.** No hay registro, correo, teléfono ni RUT.
- **Los datos de la compra son ficticios** y ya vienen escritos. No se pueden editar.
- **Nada se envía a un servidor.** No hay backend, base de datos, analítica ni cookies.
- **El avance se guarda solo en el aparato**, en `localStorage`, con la clave `tienda-escuela:v1`.
  Guarda tres cosas: si la persona aceptó practicar, si quiere voz automática y qué respondió en
  cada compra. Se borra desde «Mi avance» → «Borrar mi avance».
- **La app solo sale a internet si la persona lo pide:** al tocar «Preguntarle a alguien de
  confianza» (abre WhatsApp) o el enlace de una fuente.
- **Las claves** viven solo en `.env`, que está en `.gitignore`. No se usa el prefijo `VITE_` para
  ninguna clave. ElevenLabs y Firecrawl solo se llaman desde scripts de Node.

## Accesibilidad

WCAG 2.2 es la referencia. No es una certificación.

- Texto base de 20 px, interlineado de 1,5 y títulos de 28 px o más. Una prueba automática impide
  usar letras más chicas.
- Contraste de 4,5:1 o más. `src/lib/contrast.ts` lo calcula y `tests/palette.test.ts` comprueba
  cada par de colores.
- Botones de 56 px de alto o más, con texto y separados. Cada aviso tiene 3 opciones.
- El color nunca es la única señal: ✓ o ✗ con palabras, señales subrayadas y con número, y el guía
  resalta con borde grueso, flecha y texto.
- Sin límites de tiempo. Nada desaparece solo.
- Todo funciona con teclado y el foco se ve sobre cualquier fondo.
- Los avisos son diálogos accesibles: `role="dialog"`, `aria-modal`, el foco entra y vuelve.
- Al responder, el foco pasa al resultado y una región `aria-live="polite"` avisa que las señales
  quedaron marcadas.
- La voz nunca reemplaza al texto. Se puede apagar, y la tecla Escape la detiene.
- Se respeta `prefers-reduced-motion`.
- Funciona a 360 px y a 320 px de ancho, y con zoom al 200%.

## Cómo se mide el beneficio

La persona hace una compra sin guía antes de practicar y otra después. Se comparan 4 medidas:

1. ¿Terminó la compra?
2. ¿Cuántas veces tocó «Ayuda»?
3. ¿Cuántas trampas detectó? Dudar («No estoy seguro») cuenta como conducta segura.
4. ¿Cuántos avisos reales tomó por trampa?

«Mi avance» lo dice en palabras. Por ejemplo: «Antes: terminó la compra con 3 ayudas y no notó la
trampa. Ahora: terminó la compra sin pedir ayuda y detectó la trampa.»

## Estructura

```
src/
  App.tsx              pantallas y recorrido
  types.ts             tipos del proyecto
  styles.css           estilos propios, paleta verde
  components/          tienda, avisos, guía, menú, avance, modo llamada
  data/                contenido en JSON: productos, tareas, momentos, guía, textos, audios
  lib/                 puntaje, voz, buscador, carro, contraste, guardado local
scripts/
  research.mjs         investigación con Firecrawl
  generate-audio.mjs   voz con ElevenLabs
research/sources.json  fuentes encontradas
tests/                 pruebas unitarias (Vitest)
e2e/                   pruebas de punta a punta (Playwright)
docs/                  one-pager, pitch, demo y fuentes
public/audio/          MP3 de la voz (vacío hasta correr npm run audio)
```

## Publicar

**Sitio publicado:** <https://tertulias-hackaton.vercel.app> (Vercel, desde el 2 de diciembre de 2026).

Antes de publicar de nuevo, revise que no se suba ninguna clave:

```bash
git ls-files | grep -E "\.env$|research/raw" || echo "OK: sin claves ni contenido crudo"
```

**Publicar de nuevo en Vercel** (sube los archivos de esta carpeta):

```bash
npx vercel@latest --prod
```

Si Vercel pregunta «Pull development environment variables into .env.local?», responda `n`. La app
no usa variables de entorno.

**Probar el sitio publicado** con las 9 pruebas de punta a punta:

```bash
E2E_BASE_URL=https://tertulias-hackaton.vercel.app npm run test:e2e
```

**Subir los cambios a GitHub:**

```bash
git push origin develop
```

**Netlify**, como alternativa:

```bash
npm run build && npx netlify-cli deploy --prod --dir=dist
```

## Documentos

- [`docs/one-pager.md`](docs/one-pager.md): el proyecto en una página.
- [`docs/pitch.md`](docs/pitch.md): guion de 5 minutos.
- [`docs/demo.md`](docs/demo.md): recorrido de la demo y qué hacer si falla el wifi.
- [`docs/fuentes.md`](docs/fuentes.md): fuente de cada momento y columna «Verificado por».
