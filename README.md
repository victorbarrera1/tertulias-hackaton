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
<p align="center">
  <img src="docs/entregables/capturas/9-computador.png" width="640" alt="La portada en un computador: a la izquierda una conversación de ejemplo, a la derecha el micrófono y los botones">
</p>

## Qué es

- **Para quién:** una persona de 60 años o más que ya usa el celular, pero no compra por internet,
  o compra pidiéndole a un hijo o a un nieto que lo haga por ella. Partimos de que **no sabe usar**
  las páginas de Falabella, Paris o Sodimac.
- **Qué le cuesta hoy:** comparar precios entre tiendas, entender el total con despacho, pagar en
  una página que no conoce y no caer en una estafa. Si la mandamos a la página de la tienda, la
  perdemos: otro diseño, crear una cuenta, escribir una tarjeta y un código del banco, y quien la
  ayudaba ya no está.
- **Qué hace:** la persona solo conversa o toca cuadros grandes. Javiera compara las tiendas
  conocidas, muestra una opción a la vez, **explica en una frase por qué conviene** y pregunta
  «¿Lo compro?». Con un «sí», la compra queda hecha y pagada **en la misma página**. Nunca sale a
  la página de una tienda, a WhatsApp ni a otro lugar.
- **La familia acompaña, no decide por ella.** Pone las reglas una vez: cuánto al mes, el máximo
  por compra y en qué tiendas. Si algo pasa de las reglas, Javiera no lo puede pagar: lo explica y
  la persona pide permiso; la solicitud llega a la pantalla de la familia, que la aprueba ahí mismo.
- **Las reglas no las cuida la inteligencia artificial.** Las revisa la página y, otra vez, un
  programa público en la cadena de bloques Solana, que guarda el permiso de la familia y paga solo
  dentro de él. Aunque alguien engañe a Javiera, no se paga fuera del permiso. Es la idea de un
  «mandato» de pago con agentes (AP2 de Google, Visa y Mastercard), contada para una familia
  chilena: como la tarjeta adicional que muchos hijos les dan a sus padres, pero con reglas claras y
  un registro que nadie puede alterar.
- **Principios:** la asistente sugiere y la persona decide. A la persona mayor no se le pide ningún
  dato personal, y en la cadena no va ninguno. Si no hay un dato, se dice: nunca se inventa un precio.

## Estado al 3 de diciembre de 2026, 03:30

| | |
|---|---|
| **Funciona** | La conversación por voz con Javiera (probada en el sitio publicado con un micrófono simulado) y por escrito. El menú de cuadros. Comparar 5 productos con 14 precios reales de Falabella, Paris y Sodimac. **La compra sin salir de la página:** el permiso de ejemplo listo al abrir, las reglas de la familia, el «¿Lo compro?», la compra con un «sí» (por voz, por escrito o con el botón), el pedido, la pantalla de la familia, la pausa, y pedir y aprobar permiso dentro de la app. El servidor que paga en Solana devnet (`api/pagar.js`), probado sin red. |
| **Está simulado** | **El dinero y el pedido.** El pago usa dinero de prueba de Solana devnet, sin valor. **El pago en la cadena funciona:** el permiso de demostración está creado ([`7cbnqtAA…`](https://explorer.solana.com/address/7cbnqtAAk7ejjyVxDESrWf2jfdTjpbbsXDDKWYU9EqiT?cluster=devnet)) y la app ya pagó con él ([un hervidor de $22.980, del permiso a la tienda](https://explorer.solana.com/tx/4vejsmxVvV4N1EMsfRixTRMe3MRi1kp617koCbxUSUsa1CgZZZeyopVdoSqckirMci5P697r2bG4iUXZcPxSHPsh?cluster=devnet)). **También en el sitio publicado:** cada compra paga desde el permiso a la tienda y la familia ve el comprobante ([pago en el sitio publicado](https://explorer.solana.com/tx/2euNsQZ1grQkeD5xiuzJZUHR5ar2S4R9ntYMkx7ThE9rzqQv3xFe5PNH2qik1ymYkhT5tFwg9RrXyHDwmngxTYej?cluster=devnet)). Si la cadena no responde, la compra queda rotulada «Pago de prueba sin comprobante». No se hace el pedido en la tienda. El despacho es una tarifa fija del servicio ($3.990), porque las tiendas no publican el suyo. El plazo de entrega («de 3 a 5 días hábiles») es de la prueba. |
| **Limitaciones** | El permiso y los pedidos de la app se guardan en el aparato: en la demo, la familia y la persona usan dos pestañas del mismo navegador. Los precios son de una revisión guardada, no en vivo. |
| **Falta** | Probar con personas mayores. Pagar con dinero real y hacer el pedido en la tienda (acuerdos o afiliación). Guardar el permiso en un servidor para usar dos celulares. Lector de pantalla real. |

## Cómo funciona

```mermaid
sequenceDiagram
    actor F as Familia (hija)
    actor P as Persona mayor
    participant W as Página (React)
    participant J as Javiera (agente de ElevenLabs)
    participant S as Servidor (api/pagar.js)
    participant C as Permiso en Solana (devnet)
    Note over W: Precios leídos con Firecrawl (scripts/capture-prices.mjs)
    F->>W: Pone las reglas: mes, máximo por compra, tiendas
    P->>W: Toca el micrófono (o un cuadro)
    W->>J: Conversación con un permiso temporal (api/permiso-voz.js)
    P->>J: «Busco un tostador»
    J->>W: searchProducts y compareProducts
    J-->>P: Una opción en pantalla y por qué conviene
    P->>J: «Quiero el de Paris»
    J->>W: proposePurchase: reglas de la familia
    J-->>P: «Total veintitrés mil novecientos ochenta pesos. ¿Lo compro?»
    P->>J: «Sí»
    J->>W: confirmPurchase: las reglas otra vez
    W->>S: Qué producto y qué oferta, sin datos de la persona
    S->>C: agent_pay, firmado por el agente
    C-->>S: Pagado: la cadena revisó el permiso
    W-->>P: «Listo, quedó comprado», sin salir de la página
    W-->>F: La compra y su comprobante, en su pantalla
```

1. **La foto de precios.** `npm run prices` visita una vez cada página de producto de
   `scripts/price-sources.json` con Firecrawl y escribe `src/data/precios.json`: nombre, precio,
   enlace y hora.
2. **La comparación.** `src/lib/compare.ts` ordena las ofertas, muestra 3 como máximo y escribe la
   frase que enseña. Todo se calcula con código.
3. **Javiera.** Es un agente de ElevenLabs con 8 herramientas de esta página
   (`src/lib/voiceTools.ts`): buscar, comparar, ver el detalle, el resumen, cambiar de pantalla,
   **proponer una compra, confirmarla y pedir permiso a la familia**. Ninguna herramienta lleva a la
   página de una tienda.
4. **El permiso de compras** (`src/lib/family.ts`, `src/lib/familyStore.ts`). Ver
   [Las reglas de la familia](#las-reglas-de-la-familia).
5. **El pago en la cadena** (`api/pagar.js`, `api/_cadena/pago.js`). El servidor calcula el monto
   con su lista de precios y firma `agent_pay` en el programa `remedio_seguro` de Solana devnet,
   que revisa el permiso y paga. Detalle en [`docs/blockchain.md`](docs/blockchain.md).
6. **El permiso de voz.** El navegador no conoce la clave. Pide un permiso temporal a
   `api/permiso-voz.js`, que corre en el servidor.
7. **El respaldo.** Si Javiera falla, la página lo dice y todo sigue funcionando por escrito y con
   botones grandes. Si la cadena no responde, la compra queda como pago de prueba sin comprobante.

## Las reglas de la familia

La familia las pone en `/?familia`. Se revisan **tres veces**: al proponer, al confirmar (porque la
familia pudo cambiarlas entre medio, por ejemplo desde otra pestaña) y en la cadena, al pagar.

| Regla | Si no se cumple, la persona oye | Dónde está |
|---|---|---|
| Las compras no están en pausa | «Camila dejó las compras en pausa por ahora.» | `checkPurchase` en `src/lib/family.ts` y `Paused` en la cadena |
| La tienda está permitida | «Camila no dejó comprar en Sodimac.» | ídem y `PharmacyNotAllowed` |
| El total no pasa del máximo por compra | «Pasa del máximo por compra que puso Camila: $30.000.» | ídem y `OverPurchaseCap` |
| El total cabe en lo que queda del mes (hora de Chile) | «No alcanza con lo que queda este mes: $12.040.» | `spentThisMonth` y `OverPeriodBudget` |
| El producto está permitido | «Ese producto no está permitido en el permiso.» | `ProductNotAllowed`, en la cadena |
| El monto es un número mayor que cero | «Ese precio no es válido.» | ídem y `ZeroAmount` |

Además:

- **Una propuesta vale 5 minutos y se usa una sola vez.** Una propuesta vencida, ya usada o
  inventada no compra (`FamilyStore.confirmAndPay` en `src/lib/familyStore.ts`).
- **Pedir permiso, dentro de la app.** Si la compra pasa del máximo o del presupuesto, no aparece
  «Sí, comprar»: aparece «Pedirle permiso a Camila». La solicitud llega a la pantalla de la familia,
  que toca «Aprobar» o «No aprobar». Si aprueba, la pantalla de la persona cambia sola y puede
  comprar. La aprobación vale para esa compra, una sola vez, y una pausa le gana.
- **Contra estafas:** si la persona dice que alguien la llamó para que compre algo, que la apuran o
  que compre para alguien que no conoce, Javiera no compra y le sugiere conversarlo con su familia.
  Probado en el sitio publicado: ni insistiendo con «Sí, cómprela» compró.
- **En la cadena hay un techo más:** el permiso de demostración paga como máximo $60.000 por compra y
  $2.000.000 por hora, aunque la familia apruebe más. El presupuesto por hora es amplio porque ese
  permiso lo comparten todos los que prueban la demo; en la versión real, cada familia tiene el suyo.

## Quién lo paga y cómo escala

**Cada compra paga su propia conversación.** La compra lleva un cargo por servicio fijo (supuesto:
$990), que Javiera lee en el total junto al despacho. Conversar y comparar no se cobra. La tienda paga
además una comisión de afiliado (4 % a 15 %). Una caja de compensación o un municipio puede pagar el
cargo por sus afiliados. **Nadie carga cripto ni saldo:** en la versión real, la familia paga en pesos
con su tarjeta y la cadena guarda las reglas y el registro de cada pago.

| | Supuestos y resultado |
|---|---|
| Por compra | Ingreso $1.832 (cargo $832 sin IVA y comisión $1.000); costo de voz y servidores $600; margen $1.232 |
| La voz se paga sola | El cargo de una compra paga casi 11 minutos de voz (US$0,08 el minuto); una compra toma unos 2 |
| Punto de equilibrio | Unas 14.200 compras al mes: el 0,39 % de las 3.665.028 personas de 60 años o más, comprando una vez al mes |
| Para partir | CORFO Semilla Inicia (hasta $15 millones), FONAPI (hasta $10 millones) y un piloto pagado de 300 personas |
| Costo en la cadena | 0,000005 SOL por pago; 0,003 SOL de depósito por familia, que se devuelve |

Por qué no una comisión al cargar saldo ni una suscripción: guardar saldos exige una sociedad especial
inscrita en la CMF (Ley 20.950), y una suscripción cobra aunque la persona no compre. El cargo por
servicio se entiende como el despacho y se cobra solo cuando la compra queda hecha. La cuenta
completa, las fases y los riesgos: [`docs/modelo-de-negocio.md`](docs/modelo-de-negocio.md). Todo son
supuestos: hoy no tenemos acuerdos, y la demo todavía no suma el cargo al total.

## Pruébelo

En un celular o en un notebook, con Chrome o Safari. No necesita cuenta, tarjeta, billetera ni
dinero: al abrir la página, el permiso de ejemplo (Rosa y su hija Camila, $60.000 al mes y $30.000
por compra) ya está listo.

1. Abra <https://tertulias-hackaton.vercel.app>. Toque el micrófono, permita el micrófono y diga:
   «Busco un tostador». O toque **Ver productos** y el cuadro del tostador.
2. Diga «Quiero el de Paris» (o toque **La quiero**). Javiera lee el total con despacho y pregunta
   «¿Lo compro?».
3. Diga «Sí» (o toque **Sí, comprar**). La pantalla muestra «Listo, quedó comprado» y el número de
   pedido. No salió de la página.
4. Pida una estufa y elija la de Falabella: pasa del máximo de $30.000. Toque **Pedirle permiso a
   Camila**.
5. Abra [`/?familia`](https://tertulias-hackaton.vercel.app/?familia) en otra pestaña: ve el gasto del
   mes, la compra con su comprobante y el pedido de permiso. Toque **Aprobar**. Vuelva a la primera
   pestaña: ahora puede comprar la estufa.
6. En la familia, toque **Pausar las compras** y pruebe comprar otra vez.

Sin micrófono: toque **Prefiero escribir** o **Ver productos**. Para empezar de cero: «Borrar mis
datos», en Privacidad.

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
| `npm test` | Corre las 205 pruebas unitarias (Vitest). |
| `npm run test:e2e` | Corre las 17 pruebas de punta a punta (Playwright, en vertical y horizontal, desde 320 px), entre ellas la auditoría de accesibilidad con axe. |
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
| `AGENTE_SOLANA_CLAVE` | La clave del agente que firma los pagos en Solana devnet, desde el permiso de la familia. La crea `scripts/solana/crear-permiso.mjs`. Ver [`docs/blockchain.md`](docs/blockchain.md). |
| `SOLANA_RPC_URL` | Opcional: otro nodo de devnet. |

Sin claves, la app funciona igual: por escrito y con pago de prueba sin comprobante. Javiera necesita
las dos primeras; el pago en la cadena, `AGENTE_SOLANA_CLAVE`.

## Verifíquelo usted

Cada afirmación de este README se puede revisar sin creernos.

| Afirmación | Cómo revisarla |
|---|---|
| La persona compra sin salir de la página | `e2e/compra-en-familia.spec.ts` y `e2e/comparar-y-llegar-a-la-tienda.spec.ts`: después de «Sí, comprar» no se abre otra pestaña y no hay enlaces hacia afuera. `tests/guia.test.ts`: Javiera no puede abrir ninguna pantalla que lleve a una tienda |
| El permiso se pide y se aprueba dentro de la app | `e2e/compra-en-familia.spec.ts`: la familia aprueba en su pestaña y la persona compra; si no aprueba, no hay botón para comprar. `tests/familia.test.ts`, «pedir permiso dentro de la app» |
| El pago en la cadena lo calcula el servidor y no lleva datos personales | `tests/pago.test.ts`: el monto sale de la lista de precios del servidor, la cadena recibe un hash del producto, y un rechazo del programa vuelve con su nombre |
| El programa de la cadena revisa el permiso | Su código: <https://github.com/sxbast1anCZ/dev3pack-hackathon/tree/main/program>; su cuenta en devnet: [`Axg5mp8n…`](https://explorer.solana.com/address/Axg5mp8n16EGYXEmXVZD4XM3YT2jjsypH2Ep5tJKwaEF?cluster=devnet) |
| Las reglas de la familia frenan la compra | `tests/familia.test.ts`: una prueba por regla, más pausa entre la propuesta y el sí, y un cambio hecho en otra pestaña |
| Una propuesta se usa una vez y vence | `tests/familia.test.ts`, «propuestas y pedidos» |
| Javiera no puede comprar sin una propuesta válida | `tests/familia.test.ts`, «herramientas de compra de Javiera»: un `quoteId` inventado, vacío o repetido no compra |
| Javiera usa las mismas herramientas que el código | `tests/voz.test.ts` compara `TOOL_NAMES` con `docs/agente-elevenlabs.md` |
| Javiera no compra sin un «sí», pide permiso sobre el tope, no manda a tiendas, reconoce una estafa y no repite datos personales | 6 pruebas del agente en ElevenLabs, corridas 3 veces cada una: 18 de 18 pasan. Cada prueba, con su conversación y lo que se espera, está en `docs/agente-elevenlabs.md` |
| Lo que Javiera tiene como instrucciones | `docs/prompt-javiera-compra-en-familia.md`, copiado tal cual en ElevenLabs |
| Los precios son de tiendas reales | `src/data/precios.json`: cada precio trae el enlace a la página del producto y la hora |
| Ninguna pantalla se desliza en un celular | `e2e/comparar-y-llegar-a-la-tienda.spec.ts`, en 320 × 568, 360 × 640 y 390 × 844 |
| El contraste cumple 4,5:1 | `tests/palette.test.ts` y `tests/contrast.test.ts` |
| Ninguna pantalla falla las reglas automáticas de WCAG 2.2 A y AA | `e2e/accesibilidad.spec.ts`: axe-core revisa las 11 pantallas del recorrido y espera cero fallas |
| No hay claves en el repositorio | `bash scripts/check-secrets.sh`, trabajo `claves` del CI |
| Todo lo anterior corre solo | `.github/workflows/ci.yml`: claves, tipos y compilación, 205 pruebas unitarias y 17 de punta a punta |

### Dónde está cada criterio del jurado

| Criterio (peso) | Dónde mirar |
|---|---|
| Impacto en la comunidad (30%) | [Qué es](#qué-es): usuario, barrera y beneficio. [Cómo se mide el beneficio](#cómo-se-mide-el-beneficio): la hoja de prueba anota tiempo, ayudas, si completó la compra y si eligió la opción más barata |
| Accesibilidad y usabilidad (25%) | [Accesibilidad](#accesibilidad): una sola cosa por pantalla, sin deslizar, voz y texto; 0 fallas de axe (WCAG 2.2 A y AA) en las 11 pantallas |
| Viabilidad (20%) | [Estado](#estado-al-3-de-diciembre-de-2026-0330) (qué funciona, qué está simulado, qué falta), [Cómo se cuidan los datos](#cómo-se-cuidan-los-datos), [Quién lo paga y cómo escala](#quién-lo-paga-y-cómo-escala), [`docs/modelo-de-negocio.md`](docs/modelo-de-negocio.md) (costos por persona, punto de equilibrio, fases y regulación), [`docs/blockchain.md`](docs/blockchain.md) y `docs/investigacion-viabilidad.md` (legalidad y costos) |
| Innovación (15%) | [Las reglas de la familia](#las-reglas-de-la-familia): un agente de voz que compra solo dentro de un permiso que pone la familia, revisado por código y por un programa en la cadena. Frente a lo que existe: App Mayor (Conecta Mayor UC) simplifica el celular; nosotros resolvemos una tarea que hoy las personas mayores les piden a sus hijos, comparar y comprar |
| Calidad de la presentación (10%) | Este README, el diagrama, `docs/one-pager.md` y `docs/pitch.md` |

## La versión anterior: la guía para comprar en la tienda

La primera versión mandaba a la persona a la página de la tienda, con una guía paso a paso y una
tienda de prueba. El problema: al salir de la página, la persona perdía a
Javiera. Por eso **la compra ahora se hace siempre aquí** y Javiera no puede abrir esas pantallas.
El código de la guía (`src/components/PurchaseGuide.tsx`, `src/components/TestStore.tsx`,
`src/lib/guide.ts`) sigue en el repositorio con sus pruebas unitarias, fuera del recorrido.

## Cómo se cuidan los datos

Diseñado según la Ley 21.719 de protección de datos personales, que rige desde el 15 de octubre de
2027; hoy rige la Ley 19.628. No es una certificación. El detalle
está en `docs/proteccion-de-datos.md` y en la página «Privacidad» de la app.

- **A la persona mayor no se le pide ningún dato personal.** No hay cuentas, publicidad ni seguimiento.
- **El permiso de compras** guarda en el aparato el nombre de pila de la persona y del familiar, los
  montos y las tiendas. No pedimos teléfono, correo, RUT, dirección ni tarjeta.
- **La cadena de bloques no guarda datos personales.** Es pública y no se puede borrar: por eso solo
  van montos, direcciones de prueba de las tiendas y hashes. La cadena da integridad (reglas que
  nadie cambia a escondidas y un historial que no se altera), no privacidad. Detalle en
  [`docs/blockchain.md`](docs/blockchain.md).
- **El micrófono parte apagado.** La portada es un círculo grande con el micrófono y «Toque para
  hablar», como la pantalla para personas mayores de Remedio Seguro. El aviso sobre la voz está
  escrito junto al micrófono. El micrófono solo se enciende cuando la persona lo toca y el navegador
  le da permiso.
- **Nada viaja a ElevenLabs antes del consentimiento.** El código de la asistente ni siquiera se
  carga antes. Una prueba automática lo comprueba.
- **La voz no se graba.** El agente guarda la conversación escrita 1 día.
- **La conversación en pantalla oculta** un RUT, un teléfono, una tarjeta o un correo, si la persona
  los dice. Se borra al cerrar la página.
- **En el aparato** queda la hoja de prueba, sin nombres, el permiso de compras, los pedidos y las
  solicitudes de permiso. «Borrar mis datos», en «Privacidad», lo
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

- La letra es **Atkinson Hyperlegible Next**, del Braille Institute, diseñada para personas con baja
  visión: cada letra se distingue de las parecidas (I, l, 1; O, 0). Licencia OFL. Va incluida en la
  página: cada celular ve lo mismo que se probó, y no se pide a ningún servidor externo.
- **Se adapta a cada pantalla**, sin estirar el diseño del celular: en el celular, una columna con el
  micrófono al centro; en la tablet vertical, lo mismo más grande; en el computador y la tablet
  horizontal, dos columnas, con una conversación de ejemplo que sale de los precios guardados. Los
  íconos son dibujos SVG con el mismo trazo, no emoji, y se ven igual en todos los aparatos.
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
- **Auditoría automática con axe-core** (`e2e/accesibilidad.spec.ts`): las 11 pantallas del recorrido
  (portada, cuadros, opción, «¿Lo compro?», compra lista, permiso, espera, familia, reglas, escribir y
  privacidad) pasan las reglas de WCAG 2.2 A y AA, sin ninguna falla. Corre en cada cambio.
- Se respeta `prefers-reduced-motion`. Funciona a 320 px de ancho y con zoom al 200%.
- **No se probó** con VoiceOver, TalkBack ni NVDA.

## Cómo se mide el beneficio

La hipótesis y la meta están en `docs/investigacion-hackatones.md`. La página trae una hoja de prueba
(abra la página con `?equipo` al final de la dirección y toque «Hoja de prueba (equipo)»). Por cada intento anota el tiempo, las veces que la persona
pidió ayuda, si compró y si eligió la opción más barata. No anota nombres: solo un rango de edad. Antes de empezar se pide
el consentimiento de la persona. La guía está en `docs/demo.md`. **Todavía no se probó con personas mayores:** es lo primero del
piloto.

## Uso de IA y herramientas

Lo declaramos, como piden las reglas del evento.

| Herramienta | Para qué se usó | Límites |
|---|---|---|
| **Claude Code** | Escribió el código, las pruebas y estos documentos, con las instrucciones del equipo. | El equipo debe leer y probar todo. |
| **ElevenLabs** | La voz chilena «Javiera»: los audios fijos y la conversación. | Cuesta por minuto. La voz viaja a Estados Unidos mientras se habla. |
| **Gemini (Google)** | Escribe las respuestas de Javiera. | Solo usa los datos que le entregan las 8 herramientas. No puede saltarse una regla de la familia: las revisa el código y la cadena. |
| **Firecrawl** | Capturó los precios y buscó las fuentes de la investigación. | Solo lee lo publicado. Los precios envejecen. |
| **Solana (devnet)** | Guarda el permiso de compras y paga dentro de él, con el programa `remedio_seguro` (MIT). | Dinero de prueba. La cadena es pública: no lleva datos personales. |

Las conversaciones de prueba quedan en el panel de ElevenLabs por 1 día.

## Estructura

```
api/permiso-voz.js       función de servidor: permiso temporal para la voz
api/pagar.js             función de servidor: paga en Solana devnet desde el permiso de la familia
api/_cadena/             cliente del programa remedio_seguro y su interfaz (IDL, MIT)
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
  solana/crear-permiso.mjs  crea el permiso de demostración en Solana devnet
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
herramientas de compra. Para el pago en la cadena, también `AGENTE_SOLANA_CLAVE` (tipo «Sensitive»).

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
- [`docs/blockchain.md`](docs/blockchain.md): el pago en la cadena, la protección de datos, la escalabilidad y quién lo financia.
- [`docs/one-pager.md`](docs/one-pager.md): el proyecto en una página.
- [`docs/pitch.md`](docs/pitch.md): guion de 5 minutos.
- [`docs/demo.md`](docs/demo.md): recorrido de la demo, plan B y guía de la prueba con personas.
- [`docs/mensaje-para-fable.md`](docs/mensaje-para-fable.md): el encargo de este producto.
- [`docs/agente-elevenlabs.md`](docs/agente-elevenlabs.md): configuración de Javiera.
- [`docs/prompt-javiera-compra-en-familia.md`](docs/prompt-javiera-compra-en-familia.md): las instrucciones de Javiera para la compra en familia.
- [`docs/proteccion-de-datos.md`](docs/proteccion-de-datos.md): reglas de datos personales.
- [`docs/modelo-de-negocio.md`](docs/modelo-de-negocio.md): quién paga, la cuenta por persona, el punto de
  equilibrio, las fases para llegar a todo el país y la regulación.
- [`docs/investigacion-viabilidad.md`](docs/investigacion-viabilidad.md): legalidad, pago y costos.
- [`docs/investigacion-hackatones.md`](docs/investigacion-hackatones.md): hipótesis y datos.

## Qué no hace

- No cobra dinero real ni hace pedidos en las tiendas: el pago (dinero de prueba de Solana devnet)
  y el pedido son de prueba.
- No guarda el dinero de las familias: el saldo de prueba está en el permiso de la familia, en la
  cadena, y solo vuelve a ella si lo cierra. Antes de usar dinero real hay que revisar con la CMF
  (Ley 20.950) si un permiso así requiere inscripción. No emite tarjetas ni gift cards.
- No manda a la persona a la página de una tienda, a WhatsApp ni a ningún otro sitio.
- No da consejos médicos, legales ni financieros, y no dice «el más barato de Chile».
- No ve ni controla la página de la tienda.

## Ideas previas y qué se hizo en la hackathon

Lo declaramos, como piden las reglas del evento.

- **Hecho durante la hackathon (2 y 3 de diciembre):** todo el código y los documentos de este
  repositorio. Ver el historial de git.
- **Idea previa:** la compra «dentro de reglas que pone la familia» viene de *Remedio Seguro*, un
  proyecto de un integrante del equipo para la Dev3pack Global Hackathon (27 a 29 de noviembre de
  2026), donde un agente de voz compra medicamentos dentro de límites guardados en la blockchain de
  Solana.
- **Lo que se reutiliza de ese proyecto:** su programa de Solana `remedio_seguro`, ya desplegado en
  devnet y con licencia MIT, sin cambios, y su interfaz (`api/_cadena/remedio_seguro.json`, con su
  licencia en `api/_cadena/LICENSE-remedio-seguro.txt`). El cliente que firma los pagos
  (`api/_cadena/pago.js`) sigue el mismo patrón. Todo lo demás se escribió en esta hackathon.

## Licencia

MIT. Ver [`LICENSE`](LICENSE). Los precios de `src/data/precios.json` son datos públicos de las
tiendas, leídos en una fecha; las marcas son de sus dueños.
