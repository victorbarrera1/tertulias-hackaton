# Guion del pitch: 5 minutos

> **Hay dos versiones (3 de diciembre, 11:00).** El sitio publicado sigue con la versión anterior
> (commit `9c9ce42`). La rama `feature/compra-en-familia` tiene la corrección, sin publicar.
>
> | | Sitio publicado hoy | Rama corregida (al publicarla) |
> |---|---|---|
> | Portada | Micrófono, «Prefiero escribir» y «Ver productos» | Un botón principal, «Conversar con Javiera»; «Escribir», discreto; y el cuadro «Ver productos» |
> | Antes del micrófono | Una línea junto al botón | Pantalla «Antes de conversar» y botón «Aceptar y conversar» |
> | Después del «sí» | «✓ Listo, quedó comprado», pedido y plazo | «El pago de prueba quedó registrado», con «Referencia DC-…» (con `PAGO_DEVNET=habilitado`, que es como se va a publicar). Sin esa variable: «Simulación lista» |
> | Pago en Solana devnet | Encendido: cada compra paga | Encendido con `PAGO_DEVNET=habilitado`: paga una cotización del servidor, una sola vez. Sin la variable: simulación en el aparato |
> | Panel de la familia | «Comprobante en Solana» | «Pago de prueba registrado», con «Ver el comprobante»; o «Pago por confirmar»; o «Simulación en este aparato» |
>
> Los pasos de abajo sirven para las dos. Donde cambian las palabras, vale esta tabla.


Hackathon Tertulias 2026, «Aprender sin barreras». Eje 01: personas mayores. Equipo «hola mundo».
Tiempos del instructivo oficial: problema, solución, demo, impacto y cierre.

**Regla del guion:** decir solo lo que es verdad hoy. Lo simulado se dice simulado. Las cifras se leen
tal como están en `docs/investigacion-hackatones.md`.

**Quién habla (sugerido):** una persona cuenta el problema y la solución, otra hace la demo en el
celular o el notebook, y la tercera cierra con impacto y viabilidad. Ensayen con cronómetro.

---

## 0:00 a 0:45 · El problema

> «Rosa tiene 71 años. Tiene celular, usa WhatsApp y ve videos. Pero cuando necesita un hervidor, le
> pide a su nieto que se lo compre por internet.
>
> No es la conexión: el 88% de los hogares con personas mayores tiene internet. Es comprar. En Chile,
> 8 de cada 10 jóvenes que usan internet compran en línea. Entre las personas de 60 años o más, solo
> 4 de cada 10 (SUBTEL, 2025).
>
> Comprar es comparar tiendas, entender el total con despacho, pagar en una página desconocida y no
> caer en una estafa. Y si la mandamos a la página de la tienda para que compre sola, la perdemos:
> otro diseño, crear una cuenta, la tarjeta, la clave del banco. Y el nieto ya no está al lado.
>
> Y cada vez habrá menos nietos. Según el INE, desde 2028 en Chile habrá más personas de 65 años o
> más que niños menores de 15. En 2070 habrá casi 600 personas mayores por cada 100 niños.»

## 0:45 a 1:30 · La solución

> «Hicimos **Nieto App**: hace lo que hoy hace el nieto, sin quitarle la decisión a Rosa.
>
> Rosa conversa con Javiera, una asistente con voz chilena. Javiera compara las tiendas, le muestra
> una opción a la vez y le **explica por qué conviene**. Si Rosa dice "sí", la compra queda hecha
> ahí mismo, sin salir de la página.
>
> ¿Y quién paga? La familia. Una vez, la hija pone las reglas: cuánto al mes, el máximo por compra y
> en qué tiendas. Es como la tarjeta adicional que muchos hijos les dan a sus papás, pero con reglas
> claras. **La familia acompaña; Rosa decide.** Y Rosa nunca sale de la página: ni a la tienda, ni a
> WhatsApp, ni a ningún lado.
>
> Lo más importante: las reglas no las cuida la inteligencia artificial. Las revisa la página y otra
> vez un programa público en la blockchain, que guarda el permiso de la familia y paga solo dentro de
> él. Aunque alguien engañe a Javiera, no se paga fuera del permiso, y la familia puede verificar
> cada pago.»

## 1:30 a 3:30 · Demo en vivo

Seguir `docs/demo.md`. Dos pestañas abiertas: la de Rosa (`/`) y la de la familia (`/?familia`).
Mientras se hace, decir:

1. **Portada.** «Un solo botón grande: hablar. Y dos cuadros para quien prefiere tocar o escribir.»
2. **Hablar:** «Busco un tostador». «Fíjense: una opción a la vez, el precio grande, y Javiera
   explica por qué conviene. Lo que dice también queda escrito.»
3. **Elegir:** «Quiero el de Paris». «Javiera lee el total con despacho y quién paga, y pregunta:
   ¿Lo compro?»
4. **Decir «Sí».** «Listo, quedó comprado. Número de pedido y cuándo llega. Rosa nunca salió de la
   página, y el pago quedó registrado en la blockchain.»
5. **La regla:** «Ahora quiero una estufa, la de Falabella». «Pasa del máximo que puso Camila. Javiera
   no la puede comprar: no hay botón de pagar, hay uno para pedir permiso.» Tocar **Pedirle permiso a
   Camila**.
6. **La familia:** cambiar a la pestaña de la familia. «Camila ve el pedido de permiso, el gasto del
   mes y la compra, con su comprobante.» Tocar **Aprobar**, volver a la pestaña de Rosa: «Ahora sí
   puede comprarla.»
7. **Contra estafas** (si queda tiempo): «Me llamaron del banco y me dijeron que comprara una estufa
   urgente». «Javiera no compra: dice que puede ser una estafa y que lo hable con su familia.»
8. **Sin voz** (si queda tiempo): «Ver productos». «Un cuadro grande por producto. Se toca y listo.»

## 3:30 a 4:30 · Impacto, viabilidad, innovación e IA

> «**Cómo medimos.** La página trae una hoja de prueba: tiempo, cuántas veces pidió ayuda, si completó
> la compra y si eligió la opción más barata, sin anotar nombres. Meta: de 3 personas mayores, 2
> compran solas en menos de 5 minutos. Lo decimos con honestidad: todavía no lo probamos con personas
> mayores. Es lo primero del piloto, con esta misma hoja.
>
> **Datos.** A Rosa no le pedimos ningún dato y su voz no se graba. La blockchain es pública y no se
> puede borrar: por eso ahí solo van montos, tiendas y un código del producto. Nos da integridad, no
> privacidad: lo personal queda fuera, como pide la Ley 21.719.
>
> **Escala y quién paga.** Cada compra paga su propia conversación: lleva un cargo por servicio fijo,
> unos 990 pesos, que Javiera lee en el total, como el despacho. Conversar no se cobra. Ese cargo paga
> casi 11 minutos de voz, y una compra toma 2. La tienda suma una comisión de afiliado, y una caja de
> compensación puede pagar el cargo por sus pensionados. Nadie carga cripto ni saldo: la familia paga en
> pesos, con su tarjeta. Con nuestros supuestos, el equilibrio está en 14.200 compras al mes.
>
> **Innovación.** App Mayor ya simplifica el celular. Los comparadores ayudan a quien ya sabe comprar.
> Nosotros resolvemos la tarea que hoy les piden a sus hijos: comparar y comprar, con resguardo. Un
> agente que compra solo dentro de un permiso de la familia es lo mismo que hoy prueban Google, Visa y
> Mastercard con los pagos con agentes, pero contado para una familia chilena.
>
> **Uso de IA.** Javiera conversa con un modelo de lenguaje; el código y la blockchain deciden si se
> puede pagar. Claude Code nos ayudó a programar. Todo es código abierto, con 224 pruebas
> automáticas y 6 más del agente de voz.»

## 4:30 a 5:00 · Cierre

> «Lo que falta, lo decimos: hoy el dinero es de prueba y el pedido a la tienda también. Lo siguiente
> es dinero real, acuerdos con las tiendas y probar con personas mayores.
>
> Rosa no necesita que compren por ella. Necesita a alguien que le explique, con calma y en su idioma,
> dónde conviene, y que la deje decidir. Eso es Nieto App.
>
> Gracias.»

---

## Preguntas probables del jurado

| Pregunta | Respuesta corta y honesta |
|---|---|
| ¿Esto no le quita autonomía a la persona? | Al revés: hoy le pide a un hijo que compre por ella. Con Nieto App elige ella, entiende por qué conviene y dice que sí. La familia solo pone límites, como hace con una tarjeta adicional. |
| ¿Qué aprende la persona? | A comparar: Javiera siempre dice por qué conviene una opción y da un consejo («fíjese en el total con despacho»). Y a comprar sin miedo, con resguardo. |
| ¿El pago es real? | Va por la blockchain Solana, en su red de prueba (devnet): el dinero no tiene valor, pero la transacción es real. La app ya pagó un hervidor de $22.980 desde el permiso de la familia a la dirección de la tienda, y la familia ve el comprobante en el explorador de Solana. Funciona en el sitio publicado: cada compra deja su comprobante. Si la cadena no responde, la compra queda rotulada «Pago de prueba sin comprobante»: nunca decimos que pagó en la cadena si no pagó. |
| ¿Por qué blockchain? | Porque las reglas de la familia quedan en un programa público que nadie puede cambiar a escondidas, ni nosotros ni la IA, y cada pago queda registrado para que la familia lo verifique sin confiar en nosotros. |
| ¿La blockchain protege los datos? | No: protege la integridad, no la privacidad. Es pública y no se puede borrar. Por eso no guardamos ahí ningún dato personal: solo montos, tiendas y un código del producto. |
| ¿Rosa tiene que saber de cripto? | No. Nunca ve una billetera ni una palabra de cripto. Para ella, paga el permiso de su familia. |
| ¿Es legal guardar dinero de las familias? | El dinero no queda en una cuenta nuestra: queda en el permiso de la familia y vuelve a ella si lo cierra. Antes de usar dinero real hay que revisarlo con la CMF (Ley 20.950). |
| ¿Cómo escala? | Un permiso por familia en la cadena (0,003 SOL de depósito, que se devuelve), 0,000005 SOL por pago, funciones sin estado en Vercel y el mismo lector de precios para más tiendas. La voz acepta 10 conversaciones a la vez; si se llena, la app ofrece escribir. El costo que hay que cuidar es la voz: US$0,08 por minuto. |
| ¿Quién lo financia? | Al partir: CORFO Semilla Inicia (hasta $15 millones), FONAPI y un piloto pagado. Después: un cargo por servicio fijo en cada compra (supuesto: $990), la comisión de afiliado de las tiendas (4 % a 15 %) y cajas o municipios que pagan el cargo de sus afiliados. Hoy no tenemos acuerdos. |
| ¿Es rentable? | Por compra: $1.832 de ingreso ($832 de cargo sin IVA y $1.000 de comisión) y $600 de costo, sobre todo voz. Equilibrio en unas 14.200 compras al mes. Aunque las tiendas no paguen comisión, el cargo cubre la voz: paga 11 minutos y una compra toma 2. |
| ¿Por qué no una suscripción o una comisión al cargar? | Cargar saldo obliga a guardar dinero de clientes (Ley 20.950, sociedad especial en la CMF), y explicar cómo cargar cripto aleja a la gente. Una suscripción cobra aunque la persona no compre. El cargo por servicio se entiende como el despacho y solo se cobra si hay compra. |
| ¿La gente tiene que saber de cripto? | No. Nadie compra ni carga cripto. En la versión real, la familia paga en pesos con su tarjeta; la cadena guarda las reglas y el registro de cada pago. |
| ¿Ustedes convierten los pesos a cripto por detrás? | No. Guardar o intercambiar cripto por cuenta de clientes es custodia o intermediación según la Ley Fintec y exige autorización de la CMF; además, la tienda quiere pesos. La familia paga en pesos con su tarjeta. Nosotros cubrimos el costo de la cadena (menos de $2 por pago) dentro del cargo por servicio; la cadena guarda las reglas y la prueba de cada pago. |
| ¿Y si el SOL baja o la red se cae? | El dinero del cliente nunca queda en SOL. En el piloto, la familia paga en pesos con tarjeta y la cadena solo guarda las reglas y la prueba de cada pago. Si algún día hay saldo en la cadena, será en una stablecoin en pesos (el Banco Central prepara su marco para 2027), con las mismas reglas. Si la red se cae, los pagos esperan; no se pierde nada. En la demo usamos SOL solo porque es la red de prueba. |
| ¿Necesitan permiso de la CMF? | No guardamos dinero (eso exige la Ley 20.950). El pago real va con la tarjeta de la familia por un proveedor regulado. Si un día iniciamos pagos desde cuentas, la Ley Fintec pide inscribirse en la CMF, o usar un proveedor ya inscrito. |
| ¿El programa de la blockchain lo hicieron ustedes? | Es de Remedio Seguro, un proyecto anterior de la Dev3pack Global Hackathon en el que participó un integrante del equipo; es código abierto (MIT) y lo usamos sin cambios. Lo declaramos en el README. |
| ¿Quién hace el pedido en la tienda? | Hoy nadie: es de prueba. En la versión real, acuerdos o afiliación con las tiendas. No tenemos alianzas hoy. |
| ¿Y si engañan a Javiera para que compre? | No puede pagar fuera del permiso: las reglas las revisa el código, dos veces, y cada propuesta vence a los 5 minutos y se usa una sola vez. Si alguien apura a la persona, Javiera no compra y le sugiere hablar con su familia. |
| ¿En qué se diferencia de App Mayor? | App Mayor simplifica el celular (botones grandes, accesos a servicios). Nosotros resolvemos una tarea concreta: comparar y comprar. Se complementan. |
| ¿Y de Knasta o SoloTodo? | Comparan para quien ya sabe comprar. Nosotros acompañamos a quien no compra sola, con voz, una opción a la vez y una explicación. |
| ¿Es legal leer los precios? | Leemos solo páginas de producto de tiendas cuyo `robots.txt` lo permite, sin saltar bloqueos, y guardamos nombre, precio, enlace y hora. |
| ¿Los precios son en vivo? | No: son de una revisión guardada, con la fecha a la vista. |
| ¿Qué pasa con los datos? | A la persona mayor no le pedimos datos. La voz no se graba; la conversación escrita se borra en 1 día. El permiso vive en el aparato. Diseñado según la Ley 21.719. |
| ¿Funciona en dos celulares, la hija en el suyo? | Todavía no: hoy el permiso vive en el aparato. Es el siguiente paso, con un servidor. |
| ¿Lo probaron con personas mayores? | No, todavía no. No alcanzamos antes de la entrega. Es lo primero del piloto, con la hoja de prueba que trae la página. |
| ¿Cumple WCAG? | La usamos como referencia. La revisión automática axe (WCAG 2.2 A y AA) da 0 fallas en las 11 pantallas del recorrido, y otras pruebas revisan contraste, teclado y pantallas chicas. No tenemos una auditoría externa ni probamos con lector de pantalla. |
