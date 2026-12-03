# Pago en la cadena, datos, escalabilidad y financiamiento

Escrito el 3 de diciembre de 2026. Explica por qué Nieto App usa una cadena de bloques (Solana) y
qué entrega de verdad, qué datos van y cuáles nunca van, cómo crece y quién lo paga. Todo lo que dice
«hoy» se puede comprobar en el código; lo que dice «en la versión real» es una propuesta.

## 1. Qué hace la cadena aquí

La persona mayor dice «sí» y la compra se paga **sin salir de la página**. El pago no lo decide la
inteligencia artificial ni nuestro servidor: lo decide un programa público en Solana, que guarda el
**permiso de compras de la familia** y revisa sus reglas en cada pago.

```mermaid
sequenceDiagram
    actor P as Persona mayor
    participant W as Página
    participant S as Servidor (api/pagar.js)
    participant C as Programa en Solana (devnet)
    P->>W: «Sí, cómprelo»
    W->>W: Reglas de la familia (src/lib/family.ts)
    W->>S: Qué producto y qué oferta (sin datos de la persona)
    S->>S: Calcula el monto con su lista de precios
    S->>C: agent_pay, firmado con la clave del agente
    C->>C: Pausa, agente, tienda, producto, máximo, presupuesto y saldo
    C-->>S: Transferencia confirmada, o el nombre de la regla que no se cumplió
    S-->>W: Comprobante (firma de la transacción)
    W-->>P: «El pago de prueba quedó registrado»
```

- **El programa** es `remedio_seguro` (`Axg5mp8n16EGYXEmXVZD4XM3YT2jjsypH2Ep5tJKwaEF`), de código
  abierto (MIT), escrito por el equipo de Remedio Seguro para la Dev3pack Global Hackathon
  (27 a 29 de noviembre de 2026), del que formó parte Victor Barrera. Ya estaba desplegado en devnet;
  Nieto App lo usa sin cambiarlo. Su interfaz está en `api/_cadena/remedio_seguro.json` y su licencia
  en `api/_cadena/LICENSE-remedio-seguro.txt`. Código fuente:
  <https://github.com/sxbast1anCZ/dev3pack-hackathon/tree/main/program>.
- **El permiso** es una cuenta del programa que guarda: quién es la familia, cuál es el agente que
  puede pagar, hasta 3 tiendas permitidas, hasta 10 productos permitidos (como hash), el máximo por
  compra, el presupuesto por período, si está en pausa y las últimas 10 compras. También guarda el
  dinero de prueba.
- **Qué revisa cada parte, hoy.** Las reglas que la familia ve y cambia (mes, máximo por compra,
  tiendas, pausa) las revisa **la página, en el aparato** (`checkPurchase`). No están en un servidor
  ni en la cadena. El programa de la cadena (`agent_pay`) revisa **un permiso de demostración**,
  compartido por todos los que prueban, con sus propios topes: $60.000 por compra y $2.000.000 por
  hora. La pausa de la app no llama a `set_paused`. En la versión real, cada familia tendría su
  permiso en la cadena y ahí sí valdría «aunque engañen a Javiera, no se paga fuera del permiso».
- **El servidor no elige el monto a su gusto:** lo calcula con su propia lista de precios
  (`api/pagar.js`) y lo firma en una cotización. La página solo dice qué producto y qué oferta.
- **Hoy es dinero de prueba** (devnet): no tiene valor, y no se envía ningún pedido a una tienda.

### La firma está apagada por defecto (corrección del 3 de diciembre)

El servidor **no firma pagos** salvo que el equipo ponga `PAGO_DEVNET=habilitado`. Sin eso, cada
operación es una **simulación en el aparato**, y así lo dicen la pantalla, Javiera y el panel de la
familia. La razón es de honestidad: mientras el permiso de la familia viva en el navegador, el
servidor no puede comprobarlo, y sin una base de datos no puede garantizar entre varias copias suyas
que una operación se pague una sola vez. Firmar desde el flujo público sería prometer más de lo que se
protege.

Con la firma encendida, antes de firmar el servidor comprueba:

| Qué comprueba | Cómo |
|---|---|
| Que la cotización la emitió él | Firma HMAC-SHA256, con una clave derivada de la del agente |
| Que sigue vigente | Vale 5 minutos |
| Que es de la misma sesión | La cotización lleva un hash del identificador al azar del navegador |
| Que conserva producto, tienda y monto | Van dentro de la cotización firmada, y se compara con el precio guardado |
| Que hay confirmación explícita de esa operación | El pedido debe traer `confirmado: true` junto a esa cotización |
| Que no está pagada | Mira su memoria y el historial del permiso en la cadena (`quote_hash`) antes de firmar |

Un `Origin` correcto, un identificador elegido por la página o un «sí» que interpreta el modelo no
bastan por sí solos.

**Qué queda sin garantía, y por qué sigue apagada:** si dos copias del servidor reciben la misma
operación en el mismo instante, las dos pueden mirar la cadena antes de que llegue el primer pago. El
programa `remedio_seguro` no rechaza un `quote_hash` repetido. Cerrar eso pide una base de datos con
una operación atómica, o cambiar el programa para que la cuenta del recibo dependa del hash. Está en
`docs/estado-y-siguientes-pasos.md`.

**Decisión del equipo (3 de diciembre):** el sitio se publica con `PAGO_DEVNET=habilitado`, para
mantener el pago en devnet con comprobante, conociendo ese límite. Es dinero de prueba y el permiso
de demostración tiene sus propios topes.

**Los cuatro resultados de una operación:**

| Estado | Qué pasó | Qué dicen la pantalla y Javiera |
|---|---|---|
| Confirmado | Devnet confirmó la transferencia | «El pago de prueba quedó registrado. Esta demostración no envía un pedido a la tienda.» El comprobante lo ve la familia |
| Rechazado | El programa o el servidor dijeron que no | El motivo en una frase, y «No se cobró nada» |
| Sin confirmar | Se pidió el pago y la respuesta no llegó | «Todavía no pude confirmar el pago. No hace falta que lo repita.» La referencia quedó guardada antes de pedir el pago; la página consulta sin cobrar de nuevo |
| Simulado | El servidor no firma | «Fue una simulación en este aparato. No se pagó nada y no se envió un pedido a la tienda.» |

«Comprado», «pagado» y una fecha de entrega quedan reservados para una orden confirmada por el
comercio, que esta demostración no tiene.

## 2. Protección de datos: lo que la cadena da y lo que no

**La cadena no protege la privacidad. Protege la integridad.** Una cadena de bloques es pública y no
se puede borrar. Si guardáramos ahí datos personales, nadie podría pedir que se eliminen
(Ley 19.628, vigente; Ley 21.719, desde el 15 de octubre de 2027). Por eso:

| Va a la cadena | Nunca va a la cadena |
|---|---|
| El monto en pesos | Nombres de la persona o de la familia |
| La dirección de prueba de la tienda | RUT, teléfono, correo, dirección de despacho |
| Un hash del producto (sha256 de su id: ofusca, no oculta) | La voz o lo que la persona dijo |
| Un hash de la propuesta | Datos de tarjeta o del banco |
| La hora del pago | Cualquier dato de salud o de hábitos |

Lo que la cadena sí entrega:

- **Reglas que nadie puede cambiar a escondidas.** Solo la familia (con su clave) puede pausar o
  cerrar el permiso. El agente solo puede pagar dentro de él.
- **Un historial que no se puede alterar.** La familia puede revisar cada pago sin confiar en
  nosotros.
- **Sin custodia de nuestra parte.** El dinero está en el permiso de la familia, no en una cuenta de
  la empresa. Si la familia cierra el permiso, el saldo vuelve a ella.

Lo que hay que decir con honestidad:

- Las direcciones son seudónimas, no anónimas: si alguien sabe cuál es el permiso de una familia,
  puede ver cuánto y cuándo compra (no qué ni quién). En la versión real, cada familia usa
  direcciones nuevas y el permiso puede renovarse por período.
- Lo personal vive fuera de la cadena: en el aparato (hoy) o en un servidor con borrado (versión
  real). A la persona mayor no le pedimos ningún dato. La voz no se graba y la conversación escrita
  se borra en 1 día.

## 3. Escalabilidad

| Pieza | Hoy | Para crecer |
|---|---|---|
| Catálogo | 5 productos, 14 precios de Falabella, Paris y Sodimac, leídos con Firecrawl (`scripts/capture-prices.mjs`) | El mismo script con más páginas y tiendas; acuerdos o API de afiliados para precios en vivo |
| Permisos | Uno de demostración, compartido | Uno por familia: el programa ya lo permite (`policy_seed`) y la cuenta cuesta un depósito pequeño que se devuelve al cerrarla |
| Pagos | Solana devnet, dinero de prueba | La familia paga en pesos con su tarjeta y la cadena registra reglas y pagos. Si hay saldo en la cadena, en una stablecoin en pesos emitida por una entidad regulada, nunca en SOL: así una caída del precio del SOL no toca el dinero del cliente (ver `modelo-de-negocio.md`) |
| Servidor | Funciones de Vercel sin estado | Igual: cada pago es independiente; la cadena es el registro |
| Voz | Un agente de ElevenLabs, hasta 10 conversaciones a la vez (antes 3) | El mismo agente para todas las familias; el costo crece por minuto de conversación |
| Familia en otro celular | El permiso vive en el aparato (dos pestañas en la demo) | Guardar el permiso en un servidor con inicio de sesión de la familia |

Costos por compra, aproximados: cada pago en Solana cuesta 0,000005 SOL y el permiso de una familia
pide un depósito de 0,003 SOL que se devuelve al cerrarlo; la voz cuesta cerca de US$0,08 por minuto (ElevenLabs); escribir o tocar no cuesta nada.

## 4. Quién lo financia

La persona mayor no paga una suscripción. Proponemos tres fuentes, de la más directa a la más grande:

1. **Por cada compra:** una comisión de afiliado de la tienda y un cargo de servicio incluido en el
   despacho. Hoy no tenemos acuerdos con las tiendas.
2. **Instituciones que ya atienden a personas mayores:** cajas de compensación, municipios y
   programas públicos (SENAMA) pagan por persona usuaria, como un servicio de inclusión digital.
3. **Bancos y aseguradoras:** les interesa prevenir fraudes a personas mayores. Un permiso con
   reglas y un registro verificable baja ese riesgo.

Todo esto es una propuesta para validar, no un contrato. La cuenta completa (costos por persona,
punto de equilibrio, fases y regulación) está en [`modelo-de-negocio.md`](modelo-de-negocio.md).

## 5. Cómo probarlo y cómo se configuró

- Probar: <https://tertulias-hackaton.vercel.app> → «Ver productos» → un producto → «La quiero» →
  «Sí, comprar». La familia ve el comprobante en `/?familia`.
- Configurar el permiso de demostración (una vez): `node scripts/solana/crear-permiso.mjs
  <carpeta-de-claves-fuera-del-repo>`. Escribe `src/data/cadena.json` (solo direcciones públicas) y
  crea la clave del agente, que va en `AGENTE_SOLANA_CLAVE` del servidor. Ninguna clave entra al
  repositorio (`scripts/check-secrets.sh`).
- Pruebas: `tests/pago.test.ts` (servidor, sin red) y `tests/familia.test.ts` (reglas, permisos,
  pago aceptado, rechazado o sin cadena).
