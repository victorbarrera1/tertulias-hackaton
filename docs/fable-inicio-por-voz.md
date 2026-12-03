# Fable · Un botón para conversar con Javiera

Fable, la prioridad de Víctor es que una persona abra **Dónde Conviene**, toque un botón y Javiera le explique cómo puede ayudarle. Puede conocer el catálogo, aprender cómo se compara o pedir un producto directamente. El objetivo del recorrido es que pueda terminar su compra con autonomía, incluso si nunca ha pagado por internet.

## Así debería verse al abrir

```text
Dónde Conviene

[ 🎙  Hablar con Javiera ]

Prefiero escribir
```

**Una pantalla, un botón principal y ninguna necesidad de deslizar para empezar.** En un teléfono a tamaño de texto normal, todo lo que aparece arriba cabe en la primera vista, en vertical y horizontal. Usa la altura visible y respeta las áreas seguras. Con zoom o letra grande permite desplazarse si hace falta para que todos los controles sigan accesibles. Evita fijar `overflow: hidden` al documento. **Prefiero escribir** abre y enfoca la alternativa local. El catálogo y la ayuda aparecen cuando se solicitan; la hoja de prueba tiene entrada de equipo. [Reflujo accesible, W3C](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)

**Primer toque.** El micrófono empieza apagado. Al tocar el botón, presenta el aviso breve de uso de voz y sus opciones. Tras aceptar, solicita el permiso del navegador si corresponde y espera a que conecte. Recién ahí Javiera saluda, por voz y con la misma frase visible. Si la persona deniega el permiso, enfoca la alternativa escrita y deja que continúe. Recupera el permiso con una nueva acción de la persona si luego quiere hablar.

## La conversación que queremos

| Quién | Qué dice |
|---|---|
| Javiera, después de conectar | «Hola, soy Javiera. Puedo contarle qué productos hay, comparar precios o guiarle para pagar en la tienda. ¿Qué le gustaría saber primero?» |
| Persona | «¿Cómo funciona?» |
| Javiera | «Usted me dice qué necesita, revisamos las opciones y usted elige. Cuando llegue la hora de pagar, puedo explicarle cada paso. ¿Le cuento qué productos hay?» |
| Persona | «¿Qué tienen?» |
| Javiera | «Tenemos tostadores, hervidores, estufas eléctricas, frazadas y audífonos. ¿Cuál le interesa?» |
| Persona | «Un tostador. Tengo veinte lucas». |
| Javiera, con la foto actual | «Hay dos tostadores a $19.990, uno en Falabella y otro en Paris. Falta el despacho para saber si le alcanza. ¿Quiere que le cuente la diferencia entre los modelos?» |

Las cinco categorías y esos precios son **ejemplos del catálogo actual**. Obtén la respuesta de las ofertas vigentes cada vez. Haz una pregunta por turno, muestra su texto y permite decir «más lento», «repita» o «terminar». Si la primera frase de la persona es «busco un tostador», salta la introducción al catálogo. La bienvenida anterior es el objetivo para la versión que ya tenga la guía de pago.

## La compra continúa después del enlace

**Quién mueve la plata.** La persona paga al vendedor usando un medio que la tienda acepte y que ella ya tenga. Javiera puede explicarle qué significa cada opción y cómo reconocer el total. La app no necesita recibir fondos, emitir gift cards, gestionar recargas ni guardar tarjetas. El despacho y los descuentos condicionados pueden cambiar el total. Si supera el presupuesto, ofrece volver a comparar o dejar la compra.

| Momento | Qué debe poder hacer la persona |
|---|---|
| Antes de salir | Elegir **«Guíeme para comprar»**. Recibir un paso breve: «Al abrir la tienda, revise que sea el modelo que eligió. Después busque cómo agregarlo al carro». Dejar guardados en el dispositivo el producto, el comercio y el paso de la guía. |
| En un retail externo | Explicar antes cómo volver a Javiera en ese dispositivo. Al volver, recuperar el paso y preguntar «¿En qué parte quedó: carro, despacho o pago?». Dar una instrucción a la vez. Si pregunta «¿qué es retiro?», responder esa duda. Las instrucciones específicas de una tienda deben venir de una guía verificada y fechada. La app actual carece de visibilidad sobre el carrito y la pantalla externa. [Política de mismo origen](https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy) |
| Al autorizar el pago | Decir «Revise el total en la tienda. Si está de acuerdo, confirme usted. Los datos de pago se escriben únicamente en la página oficial». Cerrar la sesión de audio al salir y mantener el micrófono apagado durante tarjeta, claves y autorización bancaria. La persona puede volver a pedir orientación general. |
| Después del pago | Al regresar, ofrecer «Vi la confirmación», «Quedó pendiente» y «Necesito ayuda». Si hay duda o un posible cargo, orientar a revisar pedidos y el comprobante oficial antes de reintentar. Guardar «la persona informó que terminó» como tal. Solo un evento de pedido validado por el comercio habilita «pedido confirmado por la tienda». Un clic saliente es una métrica distinta. |

**Demo para la hackatón.** Añade una tienda de prueba del equipo con un artículo, despacho, total y un checkout de prueba rotulado, sin dinero real. En ese dominio sí podemos dar asistencia contextual durante el recorrido y recibir el resultado. Ensaya un cobro de prueba aprobado y otro pendiente o rechazado. Si se usa Webpay en integración, el comercio de prueba crea la transacción y comprueba el resultado en servidor; confirmar el pedido requiere asociarlo también a la orden correcta. Que funcione en esta demo no acredita integración con Falabella. [Ejemplo oficial de Webpay Plus](https://proyecto-ejemplo-node.transbankdevelopers.cl/api-reference/webpay-plus)

**Primer piloto real.** Busca una tienda colaboradora que permita integrar la guía en su propio checkout o devolver el estado del pedido por su canal autorizado. Esa es la vía para que una persona en un solo celular reciba ayuda en la misma pantalla hasta el comprobante. Mientras se acuerda, presenta los grandes retailers como comparación con orientación retomable. En una prueba con una persona mayor, mide específicamente si logra volver desde la tienda y retomar: ese cambio de pantalla puede ser la mayor barrera del producto.

## Cambios concretos

1. Simplifica [Home](../src/components/Home.tsx) y la tarjeta de voz en [App](../src/App.tsx). Conserva el consentimiento antes de pedir micrófono o conectar con el proveedor. «Prefiero escribir» siempre debe funcionar desde la URL normal, incluso si se rechaza el permiso o falla la red de voz.
2. En [las herramientas de Javiera](../src/lib/voiceTools.ts), añade una intención explícita de **listar catálogo** dentro de `searchProducts`, conservando la búsqueda por nombre. Hoy los nombres disponibles llegan como parte de una búsqueda fallida. Devuelve las categorías disponibles como resultado exitoso, sin navegar. Usa la misma lista para la búsqueda escrita. Sincroniza el saludo y la instrucción del agente con [su configuración documentada](agente-elevenlabs.md) y comprueba cuál quedó activa.
3. Reutiliza [el panel de voz](../src/components/VoiceAssistant.tsx). Al conectar, el control principal pasa a **Terminar conversación**. Mantén el estado del micrófono y la última respuesta visibles. Al terminar o salir al comercio, libera el micrófono y cancela los reintentos pendientes. Si falla la voz, ofrece la búsqueda escrita local sin obligar a reintentar.

## Cuándo darlo por listo

- En un celular de 320 px, **Hablar con Javiera** se ve al entrar. Una persona puede llegar con Tab tanto al botón como a **Prefiero escribir** y completar el recorrido sin micrófono ni audio.
- «¿Qué tienen?», «¿Qué puedo comparar?» y «Busco un tostador» funcionan en una sesión nueva. Cambiar una categoría en el catálogo cambia la respuesta de Javiera. Un producto ausente recibe una respuesta honesta.
- En un teléfono real, comprueba permiso denegado, conversación aceptada y micrófono apagado al terminar. Con lector de pantalla, comprueba que se anuncien el estado y la respuesta una vez. Conserva las pruebas del comparador y actualiza las que dependen de la portada anterior.
- En el ensayo con usuarios, abre la página y pregunta únicamente **«¿Qué productos puede comparar aquí?»**. Observa si la persona lo descubre por sí sola y qué paso le exige ayuda.
- Desde la portada hasta el comprobante de prueba, una persona puede preguntar cómo funciona, saber cuánto va a pagar, cancelar antes de autorizar y pedir ayuda si queda pendiente. Mide por separado el clic hacia la tienda, el resultado declarado por la persona y la confirmación verificable del comercio. Al volver, el micrófono permanece apagado hasta que la persona lo active.

El detalle de los hallazgos de precios, privacidad y producción está en la [revisión del comparador](revision-comparador-para-fable.md).
