# Tienda Escuela

**Una tienda en línea de práctica donde personas mayores aprenden a comprar solas y seguras.**
Hackathon Tertulias 2026 · «Aprender sin barreras» · Eje 01: personas mayores

**Problema y usuario.** Personas de más de 65 años que tienen celular, pero no compran solas por
internet: se lo piden a un hijo o a un nieto, o compran y caen en tiendas falsas. El riesgo es real.
En 2020, los reclamos por fraudes en comercio electrónico ante el SERNAC subieron 246%: de 355 a
1.230 casos (Gobierno de Chile, campaña «No hagas click», noviembre de 2020). `[PENDIENTE]` SENAMA
informa que solo un 7,5% de los mayores de 60 años hace un uso intensivo de internet; falta abrir
el documento para confirmar la cifra.

**Solución.** La persona compra de punta a punta en una tienda donde nada es real, con un guía que
le dice dónde tocar y se lo lee en voz alta. Mientras compra, aparecen por sorpresa 9 avisos: 6
trampas y 3 avisos reales, basados en alertas de SERNAC, ANCI, Correos de Chile, ChileAtiende y el
Gobierno de Chile. Ella elige entre «Seguir», «Esto es sospechoso» o «No estoy seguro». Si se
equivoca, no pierde nada y ve la explicación al tiro. La app no decide por ella y nunca dice «esto
es seguro».

**Beneficio y cómo se mide.** Una compra sin guía antes de practicar y otra después. Se comparan 4
medidas: si terminó la compra, cuántas veces pidió ayuda, cuántas trampas detectó y cuántos avisos
reales tomó por trampa. «Mi avance» lo muestra en dos frases. Todavía no hay datos de personas
reales.

**Accesibilidad.** Texto de 20 px o más y botones de 56 px o más. Contraste de 4,5:1, comprobado
con pruebas automáticas. Todo funciona con teclado y el foco se ve siempre. Los avisos son diálogos
accesibles. El color nunca es la única señal: ✓ o ✗ con palabras, y señales subrayadas y con número.
Sin límites de tiempo. La voz nunca reemplaza al texto. Funciona a 320 px de ancho y con zoom al
200%. WCAG 2.2 como referencia, no como certificación.

**Tecnología y por qué.** Vite, React y TypeScript, sin servidor ni base de datos. Es una página
estática: barata, rápida y fácil de alojar. El contenido está en archivos JSON que una persona
puede leer y corregir. Tiene 212 pruebas unitarias y 9 de punta a punta.

**Uso de IA.** Claude Code escribió el código y redactó el contenido. Firecrawl buscó las fuentes
oficiales. ElevenLabs genera la voz, una sola vez. Límites: no hay IA en vivo dentro de la app, cada
aviso cita una fuente oficial y una persona debe revisarla antes de darla por verificada.

**Viabilidad.** Costo casi cero: alojamiento estático gratuito y voz generada una sola vez. No pide
datos personales y el avance queda solo en el aparato. Sirve para municipios, centros de personas
mayores y cajas de compensación. Cualquier tienda podría sumarla como un «modo asistido» para sus
clientes mayores.

**Pendientes.** *Funciona:* el recorrido completo, los 9 avisos, el guía, «Mi avance» y el modo
llamada. *Simulado:* la tienda, los productos, el pago y todos los avisos. *Falta:* probar con
personas mayores, que una persona revise las 9 fuentes, generar la voz de ElevenLabs (hoy se usa la
voz del navegador) y probar con un lector de pantalla real.
