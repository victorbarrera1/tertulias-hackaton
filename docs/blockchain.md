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
    C-->>S: Pagado, o el nombre de la regla que no se cumplió
    S-->>W: Comprobante (firma de la transacción)
    W-->>P: «Listo, quedó comprado»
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
- **Las reglas se revisan dos veces:** en la página (`checkPurchase`, con las reglas que la familia
  ve y cambia) y en la cadena (`agent_pay`). Aunque alguien engañe a Javiera o al servidor, el
  programa no paga fuera del permiso.
- **El servidor no elige el monto a su gusto:** lo calcula con su propia lista de precios
  (`api/pagar.js`). La página solo dice qué producto y qué oferta.
- **La familia verifica cada pago** en el explorador de Solana, desde su pantalla («Comprobante en
  Solana»). Nadie puede borrar ni cambiar ese registro.
- **Hoy es dinero de prueba** (devnet): no tiene valor. Sin la clave del agente o sin red, la compra
  sigue como pago de prueba sin comprobante, y así se rotula.

## 2. Protección de datos: lo que la cadena da y lo que no

**La cadena no protege la privacidad. Protege la integridad.** Una cadena de bloques es pública y no
se puede borrar. Si guardáramos ahí datos personales, nadie podría ejercer su derecho a suprimirlos
(Ley 21.719). Por eso:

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
