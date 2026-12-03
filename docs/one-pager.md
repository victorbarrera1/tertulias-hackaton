# Dónde Conviene

**Diga o escriba qué quiere comprar. Javiera, una asistente con voz chilena, le muestra en qué tienda
conocida cuesta menos y la acompaña hasta la tienda. Usted decide y paga, en la tienda.**
Equipo «hola mundo» · Hackathon Tertulias 2026 · «Aprender sin barreras» · Eje 01: personas mayores

**1. Problema y usuario.** En Chile viven 3.665.028 personas de 60 años o más (Censo 2024). El 88% de
sus hogares tiene internet (Observatorio del Envejecimiento UC). Pero comprar en línea sigue siendo
cosa de jóvenes: lo hace el 80,1% de quienes tienen entre 16 y 29 años y usan internet, y solo el
39,9% de quienes tienen 60 años o más (SUBTEL, 2025). El freno no es la conexión: es comparar y
comprar. Nuestra usuaria ya usa internet, pero no compra en línea, o compra pidiendo ayuda a su
familia.

**Hipótesis.** Las personas mayores que ya usan internet, pero no compran en línea o compran pidiendo
ayuda, pueden comprar solas al mejor precio si un asistente de voz chileno les compara el total real
(precio más despacho) en tiendas conocidas, les explica en una frase por qué conviene y las deja en
la página de la tienda.

**2. Solución.** La persona dice «ando buscando un hervidor barato». Ve como máximo 3 opciones, la de
menor precio primero, con una frase que enseña por qué conviene. Elige, escucha el resumen de costos
y va a la tienda. Si nunca ha pagado por internet, una guía le da un paso a la vez (carro, despacho y
pago) y se retoma al volver. Puede ensayar antes en una tienda de prueba, sin dinero real. Todo se puede hacer también escribiendo, sin voz y sin mouse.

**3. Beneficio y cómo se mide.** Autonomía: comprar sin pedirle ayuda a la familia. Meta: de 3
personas de 60 años o más, al menos 2 encuentran la opción más barata y llegan a la tienda sin pedir
ayuda, en menos de 5 minutos; y en el segundo intento piden menos ayuda que en el primero. La página
trae una hoja de prueba que mide tiempo, ayudas y si la persona llegó, sin anotar nombres.
**Resultado de nuestra prueba:** `[PENDIENTE: pegar aquí el texto de «Copiar el resultado». Si la meta
no se cumple, se informa tal cual.]`

**4. Accesibilidad.** Texto de 20 px o más y botones de 56 px o más. Contraste de 4,5:1, comprobado
con pruebas automáticas. Máximo 3 opciones y una pregunta a la vez. Sin límites de tiempo. El estado
del micrófono se ve siempre, con texto. Todo lo que dice Javiera queda escrito en pantalla. Funciona
con teclado, a 320 px de ancho y con zoom al 200%. WCAG 2.2 como referencia, no como certificación.

**5. Tecnología y uso de IA.** React y TypeScript, publicado en Vercel. Voz y conversación: agente de
ElevenLabs con la voz chilena «Javiera» y el modelo Gemini de Google. La IA no inventa precios: usa
5 herramientas que leen una revisión guardada de precios reales, capturada con Firecrawl. No existe
ninguna herramienta de pago. Si no tiene un dato, dice «no tengo ese precio». Claude Code escribió el
código y estos documentos, con las instrucciones y la revisión del equipo.

**6. Viabilidad.** *Datos:* no pedimos ningún dato personal, la voz no se graba y el micrófono parte
apagado; diseñado según la Ley 21.719, que rige desde octubre de 2027. *Legalidad:* solo leemos páginas de producto de tiendas cuyo
`robots.txt` lo permite (Falabella, Paris y Sodimac), sin saltar bloqueos, y guardamos solo nombre,
precio, enlace y hora. *Pago:* la persona le paga a la tienda, en su página oficial; nuestra página nunca cobra ni ve una
tarjeta, y en el pago el micrófono queda apagado. *Costos:* la voz cuesta
US$0,08 por minuto; buscar por texto no cuesta nada. *Quién paga:* cajas de compensación, municipios
o programas para personas mayores, más la comisión de afiliado de las tiendas.

**7. Pendientes.** *Funciona:* comparar 5 productos con 14 precios reales, la búsqueda por texto, el
resumen, el enlace a la tienda, el consentimiento, la página de privacidad y la conversación con
Javiera `[PENDIENTE: confirmar la voz con micrófono en un celular; por escrito ya está comprobada]`.
*Limitaciones:* los precios son de una revisión guardada, no en vivo; el despacho lo calcula
cada tienda según la comuna, así que hoy comparamos precios y avisamos que falta sumar el despacho.
*Falta:* el total con despacho, más tiendas y productos, Mercado Libre por su API oficial, probar con
lector de pantalla y con más personas. No tenemos alianzas con las tiendas.
