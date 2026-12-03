# Modelo de negocio, financiamiento y escala

Escrito el 3 de diciembre de 2026. Las cifras con fuente están verificadas; las demás son
**supuestos**, y se dicen como tales. Hoy no tenemos acuerdos con tiendas ni instituciones.

## En una frase

**La persona mayor nunca paga.** Pagan quienes ganan cuando ella compra segura y sola: las tiendas
(una comisión por venta), las instituciones que ya la atienden (una licencia por persona activa) y,
si quiere más, la familia.

## El público

- **3.665.028 personas de 60 años o más** en Chile, el 19,8 % de la población. Ya son más que los
  menores de 15 años (INE y SENAMA, Censo 2024).
- El 88 % de sus hogares tiene internet, pero solo el 39,9 % de quienes tienen 60 años o más y usan
  internet compra en línea; entre los de 16 a 29 años, el 80,1 % (ver `docs/one-pager.md`).
- La brecha no es de conexión: es de confianza y de uso. Eso es lo que Nieto App resuelve.

## Quién paga y por qué le conviene

| Quién | Qué paga | Por qué le conviene | Referencia verificada |
|---|---|---|---|
| **Tiendas** (Falabella, Paris, Sodimac, Mercado Libre) | Comisión por venta, como afiliado | Clientes nuevos: personas mayores que hoy no compran en línea | Falabella «Creators F»: 6 % a 15 %. Mercado Libre Chile: 4 % en electrodomésticos y 8 % en hogar. Paris (Awin): 2,2 % |
| **Cajas de compensación** (Los Andes, 18, La Araucana, Los Héroes) | Licencia por pensionado activo (supuesto: $990 al mes) | Ya dan beneficios a sus pensionados afiliados; esto suma inclusión digital y prevención de estafas | Las cuatro cajas entregan beneficios a pensionados |
| **Municipios y programas públicos** (oficinas comunales de personas mayores, SENAMA) | Convenio por persona acompañada | Inclusión digital y autonomía, medibles con la hoja de prueba | — |
| **Bancos y aseguradoras** | Convenio por cliente mayor | Un permiso con reglas y un registro verificable bajan las pérdidas por fraude | — |
| **Familia** (opcional) | Plan «Familia+» (supuesto: $2.990 al mes): varias personas, avisos, dos celulares | Tranquilidad: ve cada compra y pone los límites | — |

La comisión sola no basta (ver la cuenta de abajo): **el pagador institucional es el centro del
modelo**, y la comisión es el ingreso que crece con el uso.

## De dónde sale la plata para partir (primeros 12 meses)

1. **CORFO Semilla Inicia:** hasta $15.000.000 sin devolución (75 % del proyecto); hasta
   $17.000.000 si lo lidera una mujer. La convocatoria 2026 ya cerró: apuntamos a la de 2027.
2. **FONAPI de SENADIS:** hasta $10.000.000 por proyecto de inclusión.
3. **Un piloto pagado** con un municipio o una caja de compensación: 300 personas, 3 meses.
4. Premios de hackatones y aceleradoras, si llegan.

## Cuánto cuesta atender a una persona

| Costo | Valor | Fuente |
|---|---|---|
| Voz (ElevenLabs Agents) | US$0,08 por minuto, en todos los planes, más el modelo de lenguaje | Página de precios de ElevenLabs y análisis de noviembre de 2026 |
| Modelo de lenguaje (Gemini Flash) | Cerca de US$0,001 por minuto | Ídem |
| Escribir o tocar, sin voz | Casi cero | — |
| Permiso de una familia en Solana | Depósito de 0,003 SOL por la cuenta del permiso (1.042 bytes), **que se devuelve al cerrarla** | Calculado con el programa real en devnet |
| Cada pago en Solana | 0,000005 SOL (una firma) | Comisión base de la red |
| Servidor | Funciones de Vercel sin estado: centavos por cada mil compras | — |
| Despacho | $3.990 por compra, que se suma al total y se le paga al transportista | Tarifa de la demo |

Una compra por voz duró unos **2 minutos** en las pruebas en el sitio publicado (de «quiero la estufa»
al pedido, con permiso de la familia incluido). La cuenta usa 2,5 para tener margen.

## La cuenta por persona activa al mes (supuestos)

Supuestos: dólar a $950; una compra al mes de $25.000; tres conversaciones de voz de 2,5 minutos
por compra; comisión de 4 % (la más baja de la tabla de arriba, sin contar Paris); licencia
institucional de $990.

| | Por persona al mes |
|---|---|
| Comisión (4 % de $25.000) | $1.000 |
| Licencia institucional | $990 |
| **Ingreso** | **$1.990** |
| Voz (3 × 2,5 min × US$0,08) | −$570 |
| Modelo de lenguaje, cadena y servidor | −$30 |
| **Margen** | **$1.390 (70 %)** |

- **Costos fijos** (supuesto): un equipo de 5 personas, más soporte, asesoría legal e
  infraestructura: $17.500.000 al mes.
- **Punto de equilibrio:** $17.500.000 ÷ $1.390 ≈ **12.600 personas activas**, el 0,34 % de las
  personas de 60 años o más.
- **Con el 1 %** (36.650 personas activas): $72,9 millones de ingreso y $50,9 millones de margen al
  mes; $916 millones al mes en compras de personas mayores.
- **Sin licencia institucional**, el margen baja a $400 por persona y el equilibrio sube a unas
  43.800 personas (1,2 %). Por eso la licencia va primero, y por eso la voz es el costo que hay que
  cuidar: si la persona toca o escribe, la compra casi no cuesta.

## Fases para llegar a todo el país

| Fase | Qué se hace | Quién lo paga |
|---|---|---|
| **0. Hoy** (demo) | Compra conversando sin salir de la página, reglas de la familia, permiso dentro de la app, pago en la red de prueba de Solana (probado: un pago real de $22.980 del permiso a la tienda). Dinero de prueba | El equipo |
| **1. Piloto** (meses 1 a 6) | 300 personas en una comuna. El permiso pasa a un servidor, para que la familia use su propio celular. **Pago real sin tocar el dinero:** Webpay Oneclick con la tarjeta de la familia, a través de un proveedor regulado; la cadena guarda las reglas y un registro verificable de cada pago. Acuerdos de afiliado con 2 o 3 tiendas | CORFO o FONAPI y el convenio piloto |
| **2. Regional** (meses 6 a 18) | 3 a 5 cajas o municipios. Más tiendas. Plan de voz con más conversaciones a la vez. Idea por probar: un número de teléfono para hablar con Javiera, para quien no usa internet | Licencias y comisiones |
| **3. Nacional** (desde el mes 18) | Licencias en todo el país. Si se paga desde cuentas bancarias, con un proveedor inscrito en la CMF o inscribiéndonos | Licencias, comisiones y plan Familia+ |

## Las reglas del juego (para no improvisar)

- **No guardamos el dinero de nadie.** Tener saldos de clientes exige, por la Ley 20.950, una
  sociedad de giro exclusivo inscrita en la CMF. Por eso el pago real va con la tarjeta o la cuenta
  de la familia, a través de un proveedor regulado.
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
- **Catálogo:** el ejemplo de la portada sale de los precios guardados, y cada producto tiene su
  ícono, con uno por defecto. Agregar productos o tiendas no exige tocar las pantallas.
- **Pantallas:** la portada se adapta al celular, la tablet y el computador (ver el README).

## Lo que falta para escalar (y cómo)

| Pieza | Hoy | Para crecer |
|---|---|---|
| Permiso de la familia | Vive en el aparato | Un servidor con inicio de sesión de la familia (fase 1) |
| Límite de pedidos por minuto | En la memoria de cada función | Un almacén compartido, para que valga entre servidores |
| Voz | 10 conversaciones a la vez | Plan con más conversaciones (hasta 40 en el plan Business), y priorizar tocar y escribir |
| Precios | Revisión guardada con Firecrawl | Lectura diaria y precios de los programas de afiliados |
| Pago | Red de prueba de Solana | Proveedor regulado en pesos; la cadena como registro de reglas y pagos |

## Riesgos

| Riesgo | Cómo lo bajamos |
|---|---|
| La voz cuesta más de lo previsto | Tope por conversación, tocar y escribir sin costo, plan por volumen |
| Las tiendas no aceptan | Varias tiendas y programas de afiliados públicos; la licencia institucional no depende de ellas |
| Desconfianza de las familias | Reglas que la familia controla, pausa con un toque y un registro de cada pago |
| Estafas | Javiera no compra bajo presión, las reglas frenan cualquier compra fuera del permiso y nunca se piden datos |

## Fuentes

- Censo 2024, personas mayores (INE y SENAMA, 29 de septiembre de 2026):
  <https://www.ine.gob.cl/sala-de-prensa/prensa/general/noticia/2026/09/29/en-el-pa%C3%ADs-residen-3.665.028-personas-de-60-a%C3%B1os-o-m%C3%A1s-equivalentes-al-19-8-de-la-poblaci%C3%B3n-residente>
- CORFO Semilla Inicia: <https://www.chileatiende.gob.cl/fichas/67002/1/pdf>
- Precios de ElevenLabs Agents: <https://elevenlabs.io/pricing>
- Comisiones de Mercado Libre Chile: <https://www.mercadolibre.cl/ayuda/27913>
- Ley 21.521 (Fintec): <https://www.bcn.cl/leychile/navegar?idNorma=1187323>
- Falabella, Paris, FONAPI y Ley 20.950: fuentes en `docs/investigacion-viabilidad.md`.
