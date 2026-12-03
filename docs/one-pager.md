# Dónde Conviene

**Rosa conversa con Javiera, una asistente con voz chilena. Javiera le dice dónde conviene comprar y le
enseña por qué. Si Rosa dice «sí», la compra queda hecha ahí mismo, sin salir de la página, dentro de
un permiso de compras que puso su familia.**
Equipo «hola mundo» · Hackathon Tertulias 2026 · «Aprender sin barreras» · **Eje 01: personas mayores** ·
Demo: tertulias-hackaton.vercel.app/?demo · Código abierto (MIT): github.com/victorbarrera1/tertulias-hackaton

**1. Problema y usuario.** En Chile viven 3.665.028 personas de 60 años o más (Censo 2024) y el 88% de
sus hogares tiene internet (Observatorio del Envejecimiento UC). Pero compra en línea el 80,1% de quienes
tienen entre 16 y 29 años y usan internet, y solo el 39,9% de quienes tienen 60 o más (SUBTEL, 2025).
Nuestra usuaria ya usa el celular, pero le pide a una hija que compre por ella. Le cuesta comparar, entender
el total con despacho y pagar en una página que no conoce, y teme a las estafas. Si la mandamos a la tienda,
la perdemos: otro diseño, crear una cuenta, tarjeta, clave del banco, y quien la ayudaba ya no está.

**2. Solución.** Rosa dice «busco un tostador». Ve una opción a la vez, la más barata primero, y Javiera le
explica en una frase por qué conviene. Rosa elige y Javiera le lee el total con despacho y pregunta
«¿Lo compro?». Con un «sí», la compra queda hecha en la misma pantalla y anotada en la pantalla de la familia. **La
familia acompaña, no decide:** pone las reglas una vez (cuánto al mes, máximo por compra, en qué tiendas)
y puede pausar todo. Si algo pasa de las reglas, Javiera no lo puede pagar: lo explica y ofrece pedir
permiso por WhatsApp. Quien no quiere hablar toca un menú de cuadros grandes de colores, o escribe.

**3. Beneficio y cómo se mide.** Autonomía con resguardo: comprar sin depender de otra persona y aprender a
comparar, sin riesgo de gastar de más. Meta: de 3 personas de 60 años o más, al menos 2 completan la compra
de la opción más barata sin pedir ayuda, en menos de 5 minutos, y en el segundo intento piden menos ayuda.
La página trae una hoja de prueba que mide tiempo, ayudas, si completó la compra y si eligió la opción más
barata, sin anotar nombres. **Resultado:** `[PENDIENTE: pegar el resultado de la prueba de esta mañana, tal cual salga.]`

**4. Accesibilidad.** Una sola cosa por pantalla y ninguna se desliza, desde 320 × 568 px. Texto de 20 px o
más, botones de 56 px o más y contraste de 4,5:1, comprobados con pruebas automáticas. Una pregunta a la vez y
sin límites de tiempo. Lo que dice Javiera queda escrito y el estado del micrófono se ve con texto. Funciona
con teclado y con zoom al 200%. WCAG 2.2 como referencia, no como certificación.

**5. Tecnología e IA.** React y TypeScript en Vercel. Voz: agente de ElevenLabs con la voz chilena «Javiera»
y el modelo Gemini. Precios reales de Falabella, Paris y Sodimac, capturados con Firecrawl. **La IA conversa,
pero no decide el pago:** solo puede proponer una compra y confirmarla después de un «sí»; las reglas de la
familia las revisa el código, dos veces, y una propuesta vence a los 5 minutos y se usa una sola vez. Aunque
alguien engañe a Javiera, no paga fuera del permiso. Si alguien apura a Rosa para comprar, Javiera no compra
y le sugiere hablarlo con su familia. 192 pruebas unitarias y 17 de punta a punta. Claude Code escribió el
código con las instrucciones y la revisión del equipo.

**6. Viabilidad.** *Pago:* en la versión real, la familia inscribe su tarjeta una vez en Webpay Oneclick
(Transbank) y el servicio cobra solo dentro de sus reglas; no guardamos saldo, que exigiría inscribirse en la
CMF (Ley 20.950). *Pedido:* acuerdos o afiliación con las tiendas. *Costos:* la voz cuesta cerca de US$0,08
por minuto; escribir no cuesta nada. *Quién paga:* un cargo por despacho, cajas de compensación y
municipios. *Datos:* a la persona mayor no le pedimos datos, la voz no se graba y el permiso queda en el
aparato; diseñado según la Ley 21.719.

**7. Pendientes.** *Funciona:* la conversación por voz y por escrito, comparar 5 productos con 14 precios
reales, el permiso de la familia, las reglas, la compra con un «sí», la pantalla de la familia, la pausa y el
pedir permiso. *Simulado:* el pago (tarjeta de prueba), el pedido a la tienda, el despacho (tarifa fija) y el
plazo de entrega. *Falta:* probar con más personas mayores, cobrar con Webpay, hacer el pedido real, usar
dos celulares (hoy el permiso vive en el aparato) y probar con lector de pantalla.
