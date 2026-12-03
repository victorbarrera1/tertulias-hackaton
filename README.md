# Nieto App

**Hoy, para comprar por internet, muchas personas mayores le piden ayuda a un nieto. Nieto App hace
ese trabajo, sin quitarles la decisión.**

**Javiera, una asistente con voz chilena, le dice a una persona mayor dónde conviene comprar y le
enseña por qué. Si la persona dice «sí», compra ahí mismo, sin salir de la página, con un permiso de
compras que su familia configuró: cuánto puede gastar en el mes, el máximo por compra y en qué
tiendas.**

Proyecto del equipo «hola mundo» para la Hackathon Tertulias 2026, «Aprender sin barreras» (Santiago
de Chile, 2 y 3 de diciembre de 2026). **Eje 01: personas mayores** (autonomía, confianza, seguridad
y prevención de fraudes, aprendizaje acompañado). Código abierto, licencia MIT.

**Sitio publicado:** <https://tertulias-hackaton.vercel.app> ·
**Probar la compra sin configurar nada:** [`/?demo`](https://tertulias-hackaton.vercel.app/?demo) ·
**Pantalla de la familia:** [`/?familia`](https://tertulias-hackaton.vercel.app/?familia) ·
[Verifíquelo usted](#verifíquelo-usted)

<p align="center">
  <img src="docs/entregables/capturas/2-cuadros.png" width="200" alt="Menú de cuadros de colores, uno por producto">
  <img src="docs/entregables/capturas/4-locompro.png" width="200" alt="Pantalla ¿Lo compro? con el total y quién paga">
  <img src="docs/entregables/capturas/5-listo.png" width="200" alt="Listo, quedó comprado, con el número de pedido">
</p>

## Qué es

- **Para quién:** una persona de 60 años o más que ya usa el celular, pero no compra por internet,
  o compra pidiéndole a un hijo o una nieta que lo haga por ella.
- **Qué le cuesta hoy:** comparar precios entre tiendas, entender el total con despacho, pagar en
  una página que no conoce y no caer en una estafa. Si la mandamos a la página de la tienda, la
  perdemos: la tienda tiene otro diseño, pide crear una cuenta, escribir una tarjeta y un código del
  banco, y la conversación con quien la ayudaba se corta.
- **Qué hace:** la persona solo conversa. Javiera compara las tiendas conocidas, muestra una opción
  a la vez, **explica en una frase por qué conviene** y pregunta «¿Lo compro?». Con un «sí», la
  compra queda hecha en la misma página y la familia la ve en su pantalla.
- **La familia acompaña, no decide por ella.** Pone las reglas una vez y puede pausar todo. La
  persona elige y dice que sí. Si algo pasa de las reglas, Javiera no lo puede pagar: lo explica y
  ofrece pedir permiso por WhatsApp.
- **Las reglas las aplica el código, no la inteligencia artificial.** Aunque alguien engañe a
  Javiera, la página no paga fuera del permiso. Es la misma idea de un «mandato» de pago con agentes
  (AP2 de Google, Visa y Mastercard), contada para una familia chilena: como la tarjeta adicional
  que muchos hijos les dan a sus padres, pero con reglas claras.
- **Principios:** la asistente sugiere y la persona decide. No se piden datos personales a la
  persona mayor. Si no hay un dato, se dice: nunca se inventa un precio.

## Estado al 3 de diciembre de 2026, 02:00

| | |
|---|---|
| **Funciona** | La conversación por voz con Javiera (probada en el sitio publicado con un micrófono simulado) y por escrito. Comparar 5 productos con 14 precios reales de Falabella, Paris y Sodimac. **La compra en familia**: el permiso, las 4 reglas, el «¿Lo compro?», la compra con un «sí» (por voz, por escrito o con el botón), el pedido, la pantalla de la familia, la pausa y el pedir permiso por WhatsApp. Sin permiso de compras, la guía para comprar en la tienda y la tienda de prueba. |
| **Está simulado** | **El pago y el pedido.** Paga una tarjeta de prueba (Visa terminada en 6623): no se cobra dinero real y no se hace el pedido en la tienda. El despacho es una tarifa fija del servicio ($3.990), porque las tiendas no publican el suyo. El plazo de entrega («de 3 a 5 días hábiles») es de la prueba. |
| **Limitaciones** | El permiso y los pedidos se guardan en el aparato: en la demo, la familia y la persona usan dos pestañas del mismo navegador. Los precios son de una revisión guardada, no en vivo. |
| **Falta** | Probar con personas mayores. Cobrar de verdad con Webpay Oneclick (Transbank) y hacer el pedido en la tienda (acuerdo o afiliación). Guardar el permiso en un servidor para usar dos celulares. Lector de pantalla real. |

## Cómo funciona

```mermaid
sequenceDiagram
    actor F as Familia (hija)
    actor P as Persona mayor
    participant W as Página (React)
    participant J as Javiera (agente de ElevenLabs)
    participant R as Reglas de la familia (src/lib/family.ts)
    Note over W: Precios leídos con Firecrawl (scripts/capture-prices.mjs)
    F->>W: Crea el permiso de compras: mes, máximo por compra, tiendas
    P->>W: Toca el micrófono
    W->>J: Conversación con un permiso temporal (api/permiso-voz.js)
    P->>J: «Busco un tostador»
    J->>W: searchProducts y compareProducts
    W-->>J: Ofertas ordenadas por precio
    J-->>P: Una opción en pantalla y por qué conviene
    P->>J: «Quiero el de Paris»
    J->>W: proposePurchase
    W->>R: Pausa, tienda, máximo por compra y presupuesto del mes
    R-->>W: Se puede: propuesta válida por 5 minutos
    J-->>P: «Total veintitrés mil novecientos ochenta pesos. ¿Lo compro?»
    P->>J: «Sí»
    J->>W: confirmPurchase
    W->>R: Las mismas reglas otra vez y la propuesta se usa una sola vez
    R-->>W: Pedido DC-1234
    W-->>P: «Listo, quedó comprado» en pantalla, sin salir de la página
    W-->>F: La compra aparece en su pantalla
```

1. **La foto de precios.** `npm run prices` visita una vez cada página de producto de
   `scripts/price-sources.json` con Firecrawl y escribe `src/data/precios.json`: nombre, precio,
   enlace y hora.
2. **La comparación.** `src/lib/compare.ts` ordena las ofertas, muestra 3 como máximo y escribe la
   frase que enseña. Todo se calcula con código.
3. **Javiera.** Es un agente de ElevenLabs con 7 herramientas de esta página
   (`src/lib/voiceTools.ts`): buscar, comparar, ver el detalle, el resumen, cambiar de pantalla,
   **proponer una compra y confirmarla**. Las respuestas de las herramientas no llevan enlaces.
4. **El permiso de compras** (`src/lib/family.ts`, `src/lib/familyStore.ts`). Ver
   [Las reglas de la familia](#las-reglas-de-la-familia).
5. **El permiso de voz.** El navegador no conoce la clave. Pide un permiso temporal a
   `api/permiso-voz.js`, que corre en el servidor.
6. **El respaldo.** Si Javiera falla, la página lo dice y todo sigue funcionando por escrito y con
   botones grandes. La compra también se hace con el botón «Sí, comprar».

## Las reglas de la familia

La familia las pone en `/?familia`. La página las revisa al proponer y **otra vez** al confirmar,
porque la familia pudo cambiarlas entre medio (por ejemplo, desde otra pestaña).

| Regla | Si no se cumple, la persona oye | Dónde está |
|---|---|---|
| Las compras no están en pausa | «Camila dejó las compras en pausa por ahora.» | `checkPurchase` en `src/lib/family.ts` |
| La tienda está permitida | «Camila no dejó comprar en Sodimac.» | ídem |
| El total no pasa del máximo por compra | «Pasa del máximo por compra que puso Camila: $30.000.» | ídem |
| El total cabe en lo que queda del mes (hora de Chile) | «No alcanza con lo que queda este mes: $12.040.» | ídem y `spentThisMonth` |
| El monto es un número mayor que cero | «Ese precio no es válido.» | ídem |

Además:

- **Una propuesta vale 5 minutos y se usa una sola vez.** Una propuesta vencida, ya usada o
  inventada no compra (`FamilyStore.confirm` en `src/lib/familyStore.ts`).
- **No hay otro camino para pagar.** Javiera solo tiene `proposePurchase` y `confirmPurchase`. Si
  una regla no se cumple, la pantalla no muestra «Sí, comprar»: muestra «Pedirle permiso a Camila»,
  que abre WhatsApp con el mensaje escrito. La persona elige si lo envía.
- **Contra estafas:** si la persona dice que alguien la llamó para que compre algo, que la apuran o
  que compre para alguien que no conoce, Javiera no compra y le sugiere conversarlo con su familia
  (`docs/prompt-javiera-compra-en-familia.md`).
- **Sin permiso de compras**, nada cambia respecto de la versión anterior: Javiera guía a la persona
  para comprar ella misma en la tienda ([más abajo](#sin-permiso-de-compras-la-guía-para-comprar-en-la-tienda)).

## Pruébelo

En un celular o en un notebook, con Chrome o Safari. No necesita cuenta, tarjeta ni dinero.

1. Abra [`/?familia`](https://tertulias-hackaton.vercel.app/?familia). El formulario viene con un
   ejemplo: Rosa y su hija Camila, $60.000 al mes y $30.000 por compra. Toque **Crear el permiso de
   compras**.
2. Toque **Abrir la página de Rosa**. Toque el micrófono, permita el micrófono y diga: «Busco un
   tostador».
3. Diga «Quiero el de Paris». Javiera lee el total (con despacho) y pregunta «¿Lo compro?».
4. Diga «Sí». La pantalla muestra «Listo, quedó comprado» y el número de pedido. No salió de la
   página.
5. Diga «Ahora quiero una estufa» y elija la de Falabella: pasa del máximo de $30.000. Javiera no la
   puede comprar y ofrece pedir permiso.
6. Vuelva a `/?familia`: ve el gasto del mes y la compra. Toque **Pausar las compras** y pruebe
   comprar otra vez.

Sin micrófono: en la portada toque **Prefiero escribir**, o escríbale a Javiera. El atajo
[`/?demo`](https://tertulias-hackaton.vercel.app/?demo) crea el mismo permiso de ejemplo y abre la
página de Rosa.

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
| `npm test` | Corre las 192 pruebas unitarias (Vitest). |
| `npm run test:e2e` | Corre las 17 pruebas de punta a punta (Playwright, en vertical y horizontal, desde 320 px). |
| `bash scripts/check-secrets.sh` | Revisa que ninguna clave haya entrado al repositorio. |
| `npm run prices` | Captura de nuevo los precios con Firecrawl. Necesita `FIRECRAWL_API_KEY`. |
| `npm run audio` | Genera los audios fijos con ElevenLabs. Necesita `ELEVENLABS_API_KEY`. |

### Claves

Las claves van solo en el archivo `.env`, que no entra a git. Copie `.env.example` como `.env`.
Nunca las pegue en el código ni en un chat. Ninguna lleva el prefijo `VITE_`.

| Variable | Para qué |
|---|---|
| `ELEVENLABS_API_KEY` | La voz. La usan `npm run audio` y la función `/api/permiso-voz`. |
| `ELEVENLABS_AGENT_ID` | El agente «Javiera». Para la compra en familia: `agent_4401m8x2f7fmeb18ta2tpvcphm4n`. Ver `docs/agente-elevenlabs.md`. |
| `ELEVENLABS_VOICE_ID` | La voz de los audios fijos: Javiera, `uQKt669VHGzAA4LAJAaT`. |
| `FIRECRAWL_API_KEY` | La captura de precios. |

Sin claves, la app funciona igual por escrito. Solo Javiera necesita las dos primeras.

## Verifíquelo usted

Cada afirmación de este README se puede revisar sin creernos.

| Afirmación | Cómo revisarla |
|---|---|
| La persona compra sin salir de la página | `e2e/compra-en-familia.spec.ts`: después de «Sí, comprar» no se abre otra pestaña ni otra dirección |
| Las reglas de la familia frenan la compra | `tests/familia.test.ts`: una prueba por regla, más pausa entre la propuesta y el sí, y un cambio hecho en otra pestaña |
| Una propuesta se usa una vez y vence | `tests/familia.test.ts`, «propuestas y pedidos» |
| Javiera no puede comprar sin una propuesta válida | `tests/familia.test.ts`, «herramientas de compra de Javiera»: un `quoteId` inventado, vacío o repetido no compra |
| Javiera usa las mismas herramientas que el código | `tests/voz.test.ts` compara `TOOL_NAMES` con `docs/agente-elevenlabs.md` |
| Lo que Javiera tiene como instrucciones | `docs/prompt-javiera-compra-en-familia.md`, copiado tal cual en ElevenLabs |
| Los precios son de tiendas reales | `src/data/precios.json`: cada precio trae el enlace a la página del producto y la hora |
| Ninguna pantalla se desliza en un celular | `e2e/comparar-y-llegar-a-la-tienda.spec.ts`, en 320 × 568, 360 × 640 y 390 × 844 |
| El contraste cumple 4,5:1 | `tests/palette.test.ts` y `tests/contrast.test.ts` |
| No hay claves en el repositorio | `bash scripts/check-secrets.sh`, trabajo `claves` del CI |
| Todo lo anterior corre solo | `.github/workflows/ci.yml`: claves, tipos y compilación, 192 pruebas unitarias y 17 de punta a punta |

### Dónde está cada criterio del jurado

| Criterio (peso) | Dónde mirar |
|---|---|
| Impacto en la comunidad (30%) | [Qué es](#qué-es): usuario, barrera y beneficio. [Cómo se mide el beneficio](#cómo-se-mide-el-beneficio): la hoja de prueba anota tiempo, ayudas, si completó la compra y si eligió la opción más barata |
| Accesibilidad y usabilidad (25%) | [Accesibilidad](#accesibilidad): una sola cosa por pantalla, sin deslizar, voz y texto, WCAG 2.2 como referencia |
| Viabilidad (20%) | [Estado](#estado-al-3-de-diciembre-de-2026-0200) (qué funciona, qué está simulado, qué falta), [Cómo se cuidan los datos](#cómo-se-cuidan-los-datos) y `docs/investigacion-viabilidad.md` (pago, legalidad y costos) |
| Innovación (15%) | [Las reglas de la familia](#las-reglas-de-la-familia): un agente de voz que compra solo dentro de reglas que pone la familia, aplicadas por código. Frente a lo que existe: App Mayor (Conecta Mayor UC) simplifica el celular; nosotros resolvemos una tarea que hoy las personas mayores les piden a sus hijos, comparar y comprar |
| Calidad de la presentación (10%) | Este README, el diagrama, `docs/one-pager.md` y `docs/pitch.md` |

## Sin permiso de compras: la guía para comprar en la tienda

Si la familia no dejó un permiso de compras, la persona compra en la tienda y Javiera la guía.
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

- **A la persona mayor no se le pide ningún dato personal.** No hay cuentas, publicidad ni seguimiento.
- **El permiso de compras** guarda en el aparato el nombre de pila de la persona y del familiar, los
  montos, las tiendas y, si la familia quiere, su WhatsApp. Javiera recibe los nombres y los montos,
  nunca el WhatsApp. No se pide ni se guarda una tarjeta real.
- **El micrófono parte apagado.** La portada es un círculo grande con el micrófono y «Toque para
  hablar», como la pantalla para personas mayores de Remedio Seguro. El aviso sobre la voz está
  escrito junto al micrófono. El micrófono solo se enciende cuando la persona lo toca y el navegador
  le da permiso.
- **Nada viaja a ElevenLabs antes del consentimiento.** El código de la asistente ni siquiera se
  carga antes. Una prueba automática lo comprueba.
- **La voz no se graba.** El agente guarda la conversación escrita 1 día.
- **La conversación en pantalla oculta** un RUT, un teléfono, una tarjeta o un correo, si la persona
  los dice. Se borra al cerrar la página.
- **En el aparato** queda la hoja de prueba, sin nombres, dónde va la compra guiada (producto,
  tienda y paso), el permiso de compras y los pedidos. «Borrar mis datos», en «Privacidad», lo
  borra todo. En «Familia», «Borrar el permiso de compras» borra el permiso y los pedidos.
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

- La fuente (Inter, licencia OFL) va incluida en la página: cada celular ve lo mismo que se probó, y
  no se pide a ningún servidor externo.
- Texto base de 20 px, interlineado de 1,5 y títulos de 28 px o más. Una prueba impide letras más chicas.
  En los teléfonos más bajos (568 px de alto), dos textos usan interlineado de 1,3 para que la pantalla
  quepa entera.
- Contraste de 4,5:1 o más. `tests/palette.test.ts` comprueba cada par de colores.
- Botones de 56 px de alto o más, con texto.
- **Ninguna pantalla se desliza.** Cada vista cabe entera en un celular, desde 320 × 568. Una prueba
  recorre todo el camino en tres tamaños y lo comprueba. Con zoom o letra grande sí se puede
  deslizar, para no perder contenido. La única excepción es la hoja de prueba del equipo.
- **Menú de cuadros** («Ver productos»): un cuadro grande por producto, con ícono, texto y color
  propio, como los menús de App Mayor. Se toca un cuadro y se ve dónde conviene. Cada color pasa el
  contraste de 4,5:1 con texto blanco (`tests/palette.test.ts`).
- Una sola cosa por pantalla: una pregunta grande, una tarjeta y uno o dos botones grandes. Las
  opciones de precio se ven de a una. No hay cabecera, menú desplegable, listas largas ni tablas.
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
| **Gemini (Google)** | Escribe las respuestas de Javiera. | Solo usa los datos que le entregan las 7 herramientas. No puede saltarse una regla de la familia: las revisa el código. |
| **Firecrawl** | Capturó los precios y buscó las fuentes de la investigación. | Solo lee lo publicado. Los precios envejecen. |

Las conversaciones de prueba quedan en el panel de ElevenLabs por 1 día.

## Estructura

```
api/permiso-voz.js       función de servidor: permiso temporal para la voz
src/
  App.tsx                pantallas y recorrido
  components/            inicio, comparación, compra, familia, guía, privacidad, hoja de prueba, asistente
  data/                  precios.json (foto de precios), ui-texts.json (textos fijos), audios
  lib/                   comparación, buscador, precios en palabras, herramientas de voz, privacidad,
                         reglas de la familia (family.ts) y permiso y pedidos (familyStore.ts)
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
`ELEVENLABS_AGENT_ID`. Sin ellas, Javiera no conecta y la página lo avisa. Para la compra en familia,
`ELEVENLABS_AGENT_ID` debe ser `agent_4401m8x2f7fmeb18ta2tpvcphm4n`: el agente anterior no tiene las
herramientas de compra.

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

- [`docs/estado-y-siguientes-pasos.md`](docs/estado-y-siguientes-pasos.md): estado, decisiones y pendientes, para retomar el trabajo.
- [`docs/one-pager.md`](docs/one-pager.md): el proyecto en una página.
- [`docs/pitch.md`](docs/pitch.md): guion de 5 minutos.
- [`docs/demo.md`](docs/demo.md): recorrido de la demo, plan B y guía de la prueba con personas.
- [`docs/mensaje-para-fable.md`](docs/mensaje-para-fable.md): el encargo de este producto.
- [`docs/agente-elevenlabs.md`](docs/agente-elevenlabs.md): configuración de Javiera.
- [`docs/prompt-javiera-compra-en-familia.md`](docs/prompt-javiera-compra-en-familia.md): las instrucciones de Javiera para la compra en familia.
- [`docs/proteccion-de-datos.md`](docs/proteccion-de-datos.md): reglas de datos personales.
- [`docs/investigacion-viabilidad.md`](docs/investigacion-viabilidad.md): legalidad, pago y costos.
- [`docs/investigacion-hackatones.md`](docs/investigacion-hackatones.md): hipótesis y datos.

## Qué no hace

- No cobra dinero real ni hace pedidos en las tiendas: el pago y el pedido son de prueba.
- No guarda saldo ni emite tarjetas o gift cards. La Ley 20.950 exige inscribirse en la CMF para
  eso; por eso el camino real es cargar la tarjeta de la familia con Webpay Oneclick.
- No da consejos médicos, legales ni financieros, y no dice «el más barato de Chile».
- No ve ni controla la página de la tienda.

## Ideas previas y qué se hizo en la hackathon

Lo declaramos, como piden las reglas del evento.

- **Hecho durante la hackathon (2 y 3 de diciembre):** todo el código y los documentos de este
  repositorio. Ver el historial de git.
- **Idea previa:** la compra «dentro de reglas que pone la familia» viene de *Remedio Seguro*, un
  proyecto de un integrante del equipo para la Dev3pack Global Hackathon (27 a 29 de noviembre de
  2026), donde un agente de voz compra medicamentos dentro de límites guardados en la blockchain de
  Solana. Aquí no hay blockchain ni cripto: las reglas son código de la página, pensado para una
  familia chilena. No se reutilizó código de ese proyecto.

## Licencia

MIT. Ver [`LICENSE`](LICENSE). Los precios de `src/data/precios.json` son datos públicos de las
tiendas, leídos en una fecha; las marcas son de sus dueños.
