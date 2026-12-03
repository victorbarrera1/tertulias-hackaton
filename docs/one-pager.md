# Nieto App

**Rosa conversa con Javiera, una asistente con voz chilena. Javiera le dice dónde conviene comprar y le
enseña por qué. Si Rosa dice «sí», la compra queda hecha y pagada ahí mismo, sin salir nunca de la
página, dentro de un permiso de compras que puso su familia.**
Equipo «hola mundo» · Hackathon Tertulias 2026 · «Aprender sin barreras» · **Eje 01: personas mayores** ·
Demo: tertulias-hackaton.vercel.app · Código abierto (MIT): github.com/victorbarrera1/tertulias-hackaton

**1. Problema y usuario.** En Chile viven 3.665.028 personas de 60 años o más (Censo 2024); desde 2028 habrá más
personas de 65 o más que menores de 15, y en 2070, casi 600 por cada 100 (INE). El 88% de
sus hogares tiene internet (Observatorio del Envejecimiento UC). Pero compra en línea el 80,1% de quienes
tienen entre 16 y 29 años y usan internet, y solo el 39,9% de quienes tienen 60 o más (SUBTEL, 2025).
Nuestra usuaria usa el celular, pero le pide a un nieto que compre por ella: no sabe usar las páginas de
las tiendas, le cuesta entender el total con despacho y teme a las estafas. Si la mandamos a la tienda, la
perdemos: otro diseño, una cuenta, la tarjeta, la clave del banco, y quien la ayudaba ya no está.

**2. Solución.** Rosa dice «busco un tostador», o toca un cuadro grande. Ve una opción a la vez y Javiera
le explica en una frase por qué conviene. Rosa elige, Javiera le lee el total con despacho y pregunta
«¿Lo compro?». Con un «sí», la compra queda hecha en la misma pantalla. **La familia acompaña, no decide:**
pone una vez cuánto al mes, el máximo por compra y en qué tiendas, y puede pausar todo. Si algo pasa de
las reglas, no se puede pagar: Rosa pide permiso y la solicitud llega a la pantalla de su hija, que la
aprueba ahí mismo. Nadie sale nunca a otra página. Todo funciona también tocando o escribiendo.

**3. Beneficio y cómo se mide.** Autonomía con resguardo: comprar sin depender de otra persona y aprender a
comparar, sin riesgo de gastar de más ni de caer en una estafa. Meta: de 3 personas de 60 años o más, al
menos 2 compran solas la opción más barata en menos de 5 minutos, y en el segundo intento piden menos ayuda.
La página trae una hoja de prueba que mide tiempo, ayudas, si compró y si eligió la opción más barata, sin
anotar nombres. **Estado:** todavía no probamos con personas mayores; es lo
primero del piloto, con esta misma hoja.

**4. Accesibilidad.** Una sola cosa por pantalla y ninguna se desliza, desde 320 × 568 px. Cuadros grandes
de colores con ícono y texto. Letra de 20 px o más, botones de 56 px o más y contraste de 4,5:1, comprobados
con pruebas automáticas. Una pregunta a la vez, sin límites de tiempo. Lo que dice Javiera queda escrito.
Funciona con teclado y con zoom al 200%. La revisión automática axe (WCAG 2.2 A y AA) da 0 fallas en las 11 pantallas; no es una certificación.

**5. Tecnología e IA.** React en Vercel. Voz: agente de ElevenLabs con la voz chilena «Javiera» y el modelo
Gemini. Precios reales de Falabella, Paris y Sodimac, leídos con Firecrawl. **La IA conversa; no decide el
pago.** Las reglas de la familia las revisa la página y, al pagar, otra vez un programa público en la cadena de
bloques Solana (red de prueba; ver 7), que guarda el permiso y paga solo dentro de él: aunque alguien engañe a Javiera, no
se paga fuera del permiso, y la familia puede verificar cada pago. Si alguien apura a Rosa para comprar,
Javiera no compra y le sugiere hablarlo con su familia. 222 pruebas automáticas, más 6 del agente de voz (18 de 18). Claude Code ayudó a
programar, con las instrucciones y la revisión del equipo.

**6. Viabilidad.** *Datos:* a Rosa no le pedimos ningún dato y su voz no se graba. La cadena es pública y
no se puede borrar, por eso solo guarda montos, tiendas y un código del producto: da integridad, no
privacidad; lo personal queda fuera (Ley 21.719). *Quién paga:* cada compra lleva un cargo por servicio
fijo (supuesto: $990), leído en el total como el despacho; conversar no se cobra. La tienda paga una
comisión de afiliado (4 % a 15 %) y una caja o municipio puede pagar el cargo por sus afiliados. Nadie
carga cripto: la familia paga en pesos; si hay saldo en la cadena, en una stablecoin en pesos, nunca en SOL. El cargo paga 11 minutos de voz y una compra toma 2;
equilibrio: 14.200 compras al mes (supuestos). Para partir: CORFO Semilla Inicia (hasta $15 millones).

**7. Pendientes.** *Funciona:* voz y texto con Javiera, comparar 5 productos con 14 precios reales, el
permiso y sus reglas, la compra con un «sí» sin salir de la página, pedir y aprobar permiso en la app y la
pausa. *Pago en Solana devnet:* funciona en el sitio publicado: cada compra paga del permiso a
la tienda y la familia ve el comprobante. *De prueba:* el dinero, el pedido a
la tienda, el despacho (tarifa fija) y el plazo. *Falta:* probar con más personas mayores, dinero real,
acuerdos con las tiendas y usar dos celulares.
