# Guion del pitch: 5 minutos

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
> otro diseño, crear una cuenta, la tarjeta, la clave del banco. Y el nieto ya no está al lado.»

## 0:45 a 1:30 · La solución

> «Hicimos **Nieto App**: hace lo que hoy hace el nieto, sin quitarle la decisión a Rosa.
>
> Rosa conversa con Javiera, una asistente con voz chilena. Javiera compara las tiendas, le muestra
> una opción a la vez y le **explica por qué conviene**. Si Rosa dice "sí", la compra queda hecha
> ahí mismo, sin salir de la página.
>
> ¿Y quién paga? La familia. Una vez, la hija pone las reglas: cuánto al mes, el máximo por compra y
> en qué tiendas. Es como la tarjeta adicional que muchos hijos les dan a sus papás, pero con reglas
> claras. **La familia acompaña; Rosa decide.**
>
> Y lo más importante: las reglas no las cuida la inteligencia artificial, las cuida el código.
> Aunque alguien engañe a Javiera, no puede pagar fuera del permiso.»

## 1:30 a 3:30 · Demo en vivo

Seguir `docs/demo.md`. Dos pestañas abiertas: la de Rosa (`/?demo`) y la de la familia (`/?familia`).
Mientras se hace, decir:

1. **Portada.** «Un solo botón grande: hablar. Y dos cuadros para quien prefiere tocar o escribir.»
2. **Hablar:** «Busco un tostador». «Fíjense: una opción a la vez, el precio grande, y Javiera
   explica por qué conviene. Lo que dice también queda escrito.»
3. **Elegir:** «Quiero el de Paris». «Javiera lee el total con despacho y quién paga, y pregunta:
   ¿Lo compro?»
4. **Decir «Sí».** «Listo, quedó comprado. Número de pedido y cuándo llega. Rosa nunca salió de la
   página.»
5. **La regla:** «Ahora quiero una estufa, la de Falabella». «Pasa del máximo que puso Camila. Javiera
   no la puede comprar: no hay botón de pagar, hay uno para pedirle permiso por WhatsApp.»
6. **La familia:** cambiar a la pestaña de la familia. «Camila ve el gasto del mes y la compra. Puede
   subir el tope o pausar todo.»
7. **Contra estafas** (si queda tiempo): «Me llamaron del banco y me dijeron que comprara una estufa
   urgente». «Javiera no compra: dice que puede ser una estafa y que lo hable con su familia.»
8. **Sin voz** (si queda tiempo): «Ver productos». «Un cuadro grande por producto. Se toca y listo.»

## 3:30 a 4:30 · Impacto, viabilidad, innovación e IA

> «**Cómo medimos.** La página trae una hoja de prueba: tiempo, cuántas veces pidió ayuda, si completó
> la compra y si eligió la opción más barata, sin anotar nombres. Meta: de 3 personas mayores, 2
> compran solas en menos de 5 minutos. **[Decir el resultado real de la prueba de esta mañana, tal
> como salió. Si no hubo prueba, decirlo.]**
>
> **Viabilidad.** El pago real es Webpay Oneclick: la familia inscribe su tarjeta una vez y el servicio
> cobra solo dentro de sus reglas. No guardamos saldo, que exigiría inscribirse en la CMF. A Rosa no le
> pedimos ningún dato y su voz no se graba. La voz cuesta cerca de 8 centavos de dólar por minuto.
>
> **Innovación.** App Mayor ya simplifica el celular. Los comparadores ayudan a quien ya sabe comprar.
> Nosotros resolvemos la tarea que hoy les piden a sus hijos: comparar y comprar, con resguardo. Un
> agente que compra solo dentro de un permiso de la familia es lo mismo que hoy prueban Google, Visa y
> Mastercard con los pagos con agentes, pero contado para una familia chilena.
>
> **Uso de IA.** Javiera conversa con un modelo de lenguaje; el código decide si se puede pagar.
> Claude Code nos ayudó a programar. Todo es código abierto, con 210 pruebas automáticas.»

## 4:30 a 5:00 · Cierre

> «Lo que falta, lo decimos: hoy el pago y el pedido son de prueba. Lo siguiente es Webpay, un acuerdo
> con las tiendas y probar con más personas mayores.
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
| ¿El pago es real? | No, es de prueba y lo dice la pantalla. El camino real es Webpay Oneclick de Transbank: la familia inscribe su tarjeta una vez y la página nunca la ve. |
| ¿Quién hace el pedido en la tienda? | Hoy nadie: es de prueba. En la versión real, acuerdos o afiliación con las tiendas. No tenemos alianzas hoy. |
| ¿Y si engañan a Javiera para que compre? | No puede pagar fuera del permiso: las reglas las revisa el código, dos veces, y cada propuesta vence a los 5 minutos y se usa una sola vez. Si alguien apura a la persona, Javiera no compra y le sugiere hablar con su familia. |
| ¿En qué se diferencia de App Mayor? | App Mayor simplifica el celular (botones grandes, accesos a servicios). Nosotros resolvemos una tarea concreta: comparar y comprar. Se complementan. |
| ¿Y de Knasta o SoloTodo? | Comparan para quien ya sabe comprar. Nosotros acompañamos a quien no compra sola, con voz, una opción a la vez y una explicación. |
| ¿Es legal leer los precios? | Leemos solo páginas de producto de tiendas cuyo `robots.txt` lo permite, sin saltar bloqueos, y guardamos nombre, precio, enlace y hora. |
| ¿Los precios son en vivo? | No: son de una revisión guardada, con la fecha a la vista. |
| ¿Qué pasa con los datos? | A la persona mayor no le pedimos datos. La voz no se graba; la conversación escrita se borra en 1 día. El permiso vive en el aparato. Diseñado según la Ley 21.719. |
| ¿Funciona en dos celulares, la hija en el suyo? | Todavía no: hoy el permiso vive en el aparato. Es el siguiente paso, con un servidor. |
| ¿Lo probaron con personas mayores? | Decir la verdad: cuántas personas, qué resultó y qué cambiamos. |
| ¿Cumple WCAG? | La usamos como referencia y lo probamos con pruebas automáticas (contraste, teclado, pantallas chicas). No tenemos una auditoría externa. |
