# Modelo de negocio, financiamiento y escala

Escrito el 3 de diciembre de 2026. Las cifras con fuente están verificadas; las demás son
**supuestos**, y se dicen como tales. Hoy no tenemos acuerdos con tiendas ni instituciones.

## En una frase

**Cada compra paga su propia conversación.** La compra lleva un **cargo por servicio fijo**
(supuesto: $990), que se ve y se lee en el total, igual que el despacho. Conversar, comparar y
preguntar no cuesta nada. Además, la tienda paga una comisión de afiliado. Nadie compra ni carga
cripto: la familia paga en pesos y la cadena es el cuaderno de las reglas.

## Cómo cobrar: tres opciones y por qué elegimos el cargo por servicio

| | Comisión al cargar saldo | Suscripción mensual | **Cargo por servicio en cada compra** |
|---|---|---|---|
| ¿Se entiende? | Hay que explicar qué es «cargar» y, peor, cargar cripto | Es otro pago mensual que hay que recordar | **Sí: es como el despacho.** Javiera lo lee en el total antes de «¿Lo compro?» |
| ¿Se cobra solo si hay valor? | No: se cobra antes de comprar | No: se cobra aunque no compre | **Sí: solo cuando la compra queda hecha** |
| ¿Es legal para un equipo nuevo? | **No:** guardar saldos de clientes exige, por la Ley 20.950, una sociedad especial inscrita en la CMF | Sí | **Sí**, con boleta por el servicio (paga IVA) |
| ¿Cubre la voz de ElevenLabs? | Sin relación con el uso | Gana con quien habla poco y pierde con quien habla mucho | **Sí: el cargo de una compra paga casi 11 minutos de voz, y una compra toma unos 2** |
| Riesgo | Desconfianza con el dinero de la persona mayor | Personas que se dan de baja por no usarla | Conversaciones que no terminan en compra: se acotan con topes de voz |

**Recomendación:** cargo por servicio fijo en cada compra, más la comisión de afiliado de la tienda.
Una caja de compensación o un municipio puede pagar ese cargo por sus afiliados, como un beneficio:
la persona ve «$0, lo paga su caja». La suscripción queda solo como plan opcional para familias que
quieran más (varias personas, avisos).

## Quién paga y por qué le conviene

| Quién | Qué paga | Por qué le conviene | Referencia verificada |
|---|---|---|---|
| **La familia, desde el permiso** | El cargo por servicio de cada compra (supuesto: $990) | Paga solo cuando su familiar compra, y ve cada cargo en su pantalla | — |
| **Tiendas** (Falabella, Paris, Sodimac, Mercado Libre) | Comisión por venta, como afiliado | Clientes nuevos: personas mayores que hoy no compran en línea | Falabella «Creators F»: 6 % a 15 %. Mercado Libre Chile: 4 % en electrodomésticos y 8 % en hogar. Paris (Awin): 2,2 % |
| **Cajas de compensación** (Los Andes, 18, La Araucana, Los Héroes) | Pueden pagar el cargo por servicio de sus pensionados | Ya dan beneficios a sus pensionados afiliados; esto suma inclusión digital y prevención de estafas | Las cuatro cajas entregan beneficios a pensionados |
| **Municipios y programas públicos** | Ídem, por las personas que acompañan | Inclusión digital y autonomía, medibles con la hoja de prueba | — |
| **Bancos y aseguradoras** | Convenio por cliente mayor | Un permiso con reglas y un registro verificable bajan las pérdidas por fraude | — |

## Nadie carga cripto

- **Hoy (demo):** el permiso se carga con SOL de la red de prueba, que no vale nada. Sirve para
  mostrar que las reglas las cumple un programa público y que cada pago queda registrado.
- **En el piloto:** la familia registra su tarjeta una vez (Webpay Oneclick, a través de un proveedor
  regulado) y pone las reglas. Cada compra se cobra en pesos a esa tarjeta: precio, despacho y cargo
  por servicio. **No hay saldo que cargar.** La cadena guarda las reglas y un registro verificable de
  cada pago, sin datos personales.
- Si algún día el dinero vive en la cadena, será en una **stablecoin en pesos**, nunca en SOL (ver
  abajo).

**¿Y si convertimos los pesos a cripto por detrás, para pagar en la cadena?** No conviene:

- **Es un giro regulado.** La Ley Fintec (21.521, artículo 3) trata los criptoactivos como
  instrumentos financieros: guardarlos o intercambiarlos por cuenta de clientes es custodia o
  intermediación, y exige registro y autorización de la CMF.
- **La tienda quiere pesos.** Pesos → cripto → pesos suma dos conversiones, con su costo y el riesgo
  de que el precio cambie entre medio.
- **No hace falta.** Lo valioso de la cadena no es mover el dinero, sino que las reglas de la familia
  las cumpla un programa público y que cada pago quede registrado y se pueda verificar.

Lo que sí hacemos nosotros es **cubrir el costo de la cadena**, como cualquier gasto de operación,
dentro del cargo por servicio: 0,000005 SOL por pago y un depósito de 0,003 SOL por familia, que se
recupera al cerrar el permiso. Aunque el SOL valiera US$300, un pago costaría menos de $2 y el depósito
menos de $1.000. El dinero de la familia se cobra en pesos, con su tarjeta, y va a la tienda en pesos.

## El dinero del cliente nunca queda en SOL

El precio del SOL sube y baja. Si el presupuesto de una familia estuviera en SOL y el SOL cayera un
30 %, el permiso alcanzaría para un 30 % menos de compras. Por eso:

1. **En el piloto, el dinero no vive en la cadena.** La familia paga en pesos con su tarjeta, y la
   cadena solo guarda las reglas y la prueba de cada pago. Si el SOL baja, al cliente no le pasa nada;
   a nosotros, la comisión de red nos sale más barata. Si el SOL sube 10 veces, un pago igual cuesta
   menos de $20.
2. **Si se quiere un presupuesto prepagado en la cadena**, se hará con una **stablecoin en pesos
   chilenos** (una unidad = un peso), emitida por una entidad regulada. El Banco Central anunció en
   mayo de 2026 un marco para stablecoins, con consulta pública en el cuarto trimestre de 2026 y
   normativa proyectada para 2027, que busca habilitar stablecoins en pesos emitidas por privados, con
   exigencias de liquidez, respaldo y auditoría. Una stablecoin en dólares (USDC) evita la volatilidad
   del SOL, pero no la del dólar: para gastos en pesos, conviene una en pesos.
3. **Quién la guarda:** guardar stablecoins por cuenta de familias también es custodia según la Ley
   Fintec. O lo hace un custodio inscrito en la CMF, o el permiso queda a nombre de la familia, que es
   la única que puede cerrarlo y recuperar lo que quede. En el programa actual, el permiso ya funciona
   así.
4. **El cambio técnico es acotado.** Hoy el programa mueve SOL (en la red de prueba, como
   representación de pesos). Para una stablecoin, mueve un token de Solana (SPL) desde una cuenta del
   permiso a la de la tienda, con **las mismas reglas**: tope, presupuesto, tiendas, productos y pausa.
5. **Si la red se cae**, los pagos esperan; los saldos y los registros no se pierden. En el plan con
   pesos, el dinero ni siquiera está en la cadena.

## De dónde sale la plata para partir (primeros 12 meses)

1. **CORFO Semilla Inicia:** hasta $15.000.000 sin devolución (75 % del proyecto); hasta
   $17.000.000 si lo lidera una mujer. La convocatoria 2026 ya cerró: apuntamos a la de 2027.
2. **FONAPI de SENADIS:** hasta $10.000.000 por proyecto de inclusión.
3. **Un piloto pagado** con un municipio o una caja de compensación, que cubre el cargo por servicio
   de 300 personas durante 3 meses.
4. Premios de hackatones y aceleradoras, si llegan.

## Cuánto cuesta atender a una persona

| Costo | Valor | Fuente |
|---|---|---|
| Voz (ElevenLabs Agents) | US$0,08 por minuto, en todos los planes, más el modelo de lenguaje | Página de precios de ElevenLabs y análisis de noviembre de 2026 |
| Escribirle a Javiera (sin voz) | US$0,003 por mensaje | Ídem |
| Modelo de lenguaje (Gemini Flash) | Cerca de US$0,001 por minuto | Ídem |
| Buscar escribiendo o tocar los cuadros | Cero: no usa el agente | — |
| Permiso de una familia en Solana | Depósito de 0,003 SOL por la cuenta del permiso (1.042 bytes), **que se devuelve al cerrarla** | Calculado con el programa real en devnet |
| Cada pago en Solana | 0,000005 SOL (una firma) | Medido en el primer pago real de la app |
| Servidor | Funciones de Vercel sin estado: centavos por cada mil compras | — |
| Despacho | $3.990 por compra, que se suma al total y se le paga al transportista | Tarifa de la demo |

Una compra por voz duró unos **2 minutos** en las pruebas en el sitio publicado (de «quiero la estufa»
al pedido, con permiso de la familia incluido). La cuenta usa 2,5 minutos y supone tres
conversaciones por cada compra, para tener margen.

## La cuenta por compra (supuestos)

Supuestos: dólar a $950; compra de $25.000; cargo por servicio de $990 con IVA incluido ($832 sin
IVA); comisión de afiliado de 4 % (la más baja de la tabla, sin contar Paris); tres conversaciones de
voz de 2,5 minutos por compra.

| | Por compra |
|---|---|
| Cargo por servicio, sin IVA | $832 |
| Comisión de la tienda (4 % de $25.000) | $1.000 |
| **Ingreso** | **$1.832** |
| Voz (3 × 2,5 min × US$0,08) | −$570 |
| Modelo de lenguaje, cadena y servidor | −$30 |
| **Margen** | **$1.232 (67 %)** |

- **Costos fijos** (supuesto): un equipo de 5 personas, más soporte, asesoría legal e
  infraestructura: $17.500.000 al mes.
- **Punto de equilibrio:** $17.500.000 ÷ $1.232 ≈ **14.200 compras al mes**. Si cada persona compra
  una vez al mes, son el 0,39 % de las personas de 60 años o más.
- **Con el 1 %** comprando una vez al mes (36.650 compras): $45 millones de margen y unos $28
  millones de resultado al mes, con $916 millones en compras de personas mayores.
- **Si las tiendas no pagan comisión**, el margen baja a $232 por compra y el equilibrio sube a unas
  75.000 compras al mes. Con un cargo de $1.490, el margen vuelve a $652 y el equilibrio baja a
  26.800. La comisión ayuda mucho, pero el modelo no depende solo de ella.
- **El cargo cubre su propio costo:** $832 sin IVA pagan casi 11 minutos de voz (a $76 el minuto).
  Una compra toma unos 2. Cada compra se paga sola desde el primer día.

## Cómo se cuida el gasto en voz

- **Conversar no se cobra, pero sí tiene topes:** cada conversación dura como máximo 10 minutos, y
  hay un tope de conversaciones al día. Por hacer: un tope diario de minutos de voz por aparato; al
  llegar a él, la persona sigue tocando o escribiendo, que no cuesta.
- **Lo que se puede hacer sin voz, se hace sin voz:** ver productos y buscar escribiendo no usan el
  agente. Los textos fijos de la app los lee la voz del navegador, sin costo.
- **Javiera habla corto:** su instrucción es de 3 frases como máximo por turno.
- **Precio por volumen:** con más uso, un plan mayor de ElevenLabs o un acuerdo empresa.

## Fases para llegar a todo el país

| Fase | Qué se hace | Quién lo paga |
|---|---|---|
| **0. Hoy** (demo) | Compra conversando sin salir de la página, reglas de la familia, permiso dentro de la app, pago en la red de prueba de Solana (probado: un pago real de $22.980 del permiso a la tienda). Dinero de prueba | El equipo |
| **1. Piloto** (meses 1 a 6) | 300 personas en una comuna. El permiso pasa a un servidor, para que la familia use su propio celular. Pago real en pesos con la tarjeta de la familia (Webpay Oneclick, a través de un proveedor regulado), con el cargo por servicio en el total. La cadena guarda las reglas y un registro de cada pago. Acuerdos de afiliado con 2 o 3 tiendas | CORFO o FONAPI y el convenio piloto |
| **2. Regional** (meses 6 a 18) | 3 a 5 cajas o municipios que pagan el cargo de sus afiliados. Más tiendas. Plan de voz con más conversaciones a la vez. Idea por probar: un número de teléfono para hablar con Javiera, para quien no usa internet | Cargos por servicio y comisiones |
| **3. Nacional** (desde el mes 18) | Convenios en todo el país. Si se paga desde cuentas bancarias, con un proveedor inscrito en la CMF o inscribiéndonos | Cargos por servicio, comisiones y plan opcional para familias |

## Las reglas del juego (para no improvisar)

- **No guardamos el dinero de nadie.** Tener saldos de clientes exige, por la Ley 20.950, una
  sociedad de giro exclusivo inscrita en la CMF. Por eso no hay «carga de saldo»: el pago real va con
  la tarjeta o la cuenta de la familia, a través de un proveedor regulado.
- **El cargo por servicio se informa antes de comprar** y va en el total, como pide la ley del
  consumidor. Se emite boleta por el servicio, con IVA.
- **Ley Fintec (21.521):** iniciar pagos desde cuentas bancarias exige inscribirse en el Registro de
  Prestadores de Servicios Financieros de la CMF. Mientras tanto, usamos un proveedor ya inscrito.
- **Datos personales (Ley 21.719):** la app no le pide datos a la persona mayor y la cadena no
  guarda nada personal (ver `docs/blockchain.md`). Diseñado según la ley.
- **La tienda sigue siendo la vendedora:** garantías y devoluciones son las de siempre.

## Lo que tocamos hoy para que escale

- **Voz:** el agente aceptaba solo **3 conversaciones a la vez**. Ahora acepta 10, lo máximo de la
  cuenta y sin costo extra por minuto. Si se llenan, la espera dura 45 segundos (antes, 3 minutos);
  después, la app ofrece seguir escribiendo. Cada conversación dura como máximo 10 minutos, y hay un
  tope de 200 al día: eso acota el gasto.
- **Cadena:** el permiso de demostración lo comparten todos los que prueban; su presupuesto por hora
  se subió de $150.000 a $2.000.000 para que la demo no se trabe con varios jurados a la vez.
- **Catálogo:** el ejemplo de la portada sale de los precios guardados, y cada producto tiene su
  ícono, con uno por defecto. Agregar productos o tiendas no exige tocar las pantallas.
- **Pantallas:** la portada se adapta al celular, la tablet y el computador (ver el README).

## Lo que falta para escalar (y cómo)

| Pieza | Hoy | Para crecer |
|---|---|---|
| Cargo por servicio | Es el modelo propuesto; la demo aún no lo suma al total | Sumarlo al total, leerlo en «¿Lo compro?» y mostrarlo a la familia (fase 1) |
| Permiso de la familia | Vive en el aparato | Un servidor con inicio de sesión de la familia (fase 1) |
| Límite de pedidos por minuto | En la memoria de cada función | Un almacén compartido, para que valga entre servidores |
| Voz | 10 conversaciones a la vez | Plan con más conversaciones (hasta 40 en el plan Business) y tope diario de minutos por aparato |
| Precios | Revisión guardada con Firecrawl | Lectura diaria y precios de los programas de afiliados |
| Pago | Red de prueba de Solana, en SOL de prueba | Pesos con un proveedor regulado; la cadena como registro de reglas y pagos. Si hay saldo en la cadena, en una stablecoin en pesos (token SPL), nunca en SOL |

## Riesgos

| Riesgo | Cómo lo bajamos |
|---|---|
| La voz cuesta más de lo previsto | El cargo de cada compra paga 11 minutos; topes por conversación y por día; tocar y escribir sin costo; plan por volumen |
| Las tiendas no pagan comisión | El cargo por servicio cubre la voz por sí solo; la comisión mejora el margen, no lo sostiene |
| El cargo parece caro | Es fijo y se lee antes de comprar; una caja o un municipio puede pagarlo por sus afiliados |
| El SOL baja o la red se cae | El dinero del cliente nunca queda en SOL: va en pesos con tarjeta o en una stablecoin en pesos. Una caída detiene los pagos, no borra saldos |
| Desconfianza de las familias | Reglas que la familia controla, pausa con un toque y un registro de cada pago |
| Estafas | Javiera no compra bajo presión, las reglas frenan cualquier compra fuera del permiso y nunca se piden datos |

## Fuentes

- Censo 2024, personas mayores (INE y SENAMA, 29 de septiembre de 2026):
  <https://www.ine.gob.cl/sala-de-prensa/prensa/general/noticia/2026/09/29/en-el-pa%C3%ADs-residen-3.665.028-personas-de-60-a%C3%B1os-o-m%C3%A1s-equivalentes-al-19-8-de-la-poblaci%C3%B3n-residente>
- CORFO Semilla Inicia: <https://www.chileatiende.gob.cl/fichas/67002/1/pdf>
- Precios de ElevenLabs Agents (US$0,08 por minuto, US$0,003 por mensaje): <https://elevenlabs.io/pricing>
- Comisiones de Mercado Libre Chile: <https://www.mercadolibre.cl/ayuda/27913>
- Ley 21.521 (Fintec): <https://www.bcn.cl/leychile/navegar?idNorma=1187323>
- Banco Central de Chile y stablecoins en pesos (19 de mayo de 2026):
  <https://digitalassetshub.la/noticias/chile-regulacion-stablecoins-2027/>
- Falabella, Paris, FONAPI y Ley 20.950: fuentes en `docs/investigacion-viabilidad.md`.
