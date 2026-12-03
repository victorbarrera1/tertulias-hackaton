# Guion del pitch: 5 minutos

Hackathon Tertulias 2026, «Aprender sin barreras». Eje 01: personas mayores. Equipo «hola mundo».

**Regla del guion:** decir solo lo que es verdad hoy. Lo que no está hecho se dice que no está hecho.
Las cifras se leen tal como están en `docs/investigacion-hackatones.md`.

---

## 0:00 a 0:45 · El problema

> «Rosa tiene 71 años. Tiene celular, usa WhatsApp y ve videos. Pero cuando necesita un hervidor, le
> pide a su nieta que se lo compre por internet.
>
> No es la conexión: el 88% de los hogares con personas mayores tiene internet. Es comprar. En Chile,
> 8 de cada 10 jóvenes que usan internet compran en línea. Entre las personas de 60 años o más, solo
> 4 de cada 10. Son cifras de la SUBTEL, de 2025.
>
> Comparar precios significa abrir varias tiendas, usar filtros y entender carros de compra. Rosa no
> necesita que compren por ella. Necesita poder hacerlo sola.»

## 0:45 a 1:30 · La solución

> «Hicimos Dónde Conviene. Rosa dice lo que busca, con sus palabras. Javiera, una asistente con voz
> chilena, le muestra como máximo 3 opciones en tiendas que ella conoce, la más barata primero, y le
> explica en una frase por qué conviene. Después la acompaña hasta la página de la tienda.
>
> Javiera sugiere. Rosa decide y Rosa paga, en la tienda. Nosotros nunca cobramos, nunca vemos una
> tarjeta y no le pedimos ningún dato.»

## 1:30 a 3:30 · Demo en vivo

Seguir `docs/demo.md`. Mientras se toca, decir:

1. **Inicio.** «Un solo botón grande: Hablar con Javiera. Y un enlace para quien prefiere escribir.»
2. **Consentimiento.** «El micrófono parte apagado. Antes de encenderlo, la página explica qué pasa
   con la voz, y decir que no es igual de fácil que decir que sí.»
3. **Hablar.** Preguntar: «¿Qué tienen?». Después: «Un tostador. Tengo veinte lucas».
   «Fíjense: hay un empate, y Javiera no dice que alcanza, porque falta el despacho.» «Lo que dice Javiera también queda escrito.
   Y el estado del micrófono se ve siempre, con palabras.»
4. **Comparación.** «Tres opciones como máximo. Arriba, la frase que enseña: por qué conviene la
   primera. Los precios son reales, de una revisión guardada, con la fecha y la hora.»
5. **Guía para comprar.** «Rosa nunca ha pagado por internet. La guía le da un paso a la vez y se
   retoma al volver de la tienda. En el pago, el micrófono se apaga: los datos se escriben solo en la
   página oficial. Aquí lo ensayamos en una tienda de prueba, sin dinero real.»
6. **Sin voz.** Volver al inicio, tocar «Prefiero escribir» y buscar «hervidor». «Si la voz falla, todo sigue
   funcionando.»

## 3:30 a 4:30 · Impacto, viabilidad e IA

> «**Cómo medimos.** Nuestra meta: de 3 personas mayores, al menos 2 llegan solas a la opción más
> barata en menos de 5 minutos, y la segunda vez piden menos ayuda. **[Decir el resultado real de la
> prueba de esta mañana, tal como salió.]**
>
> **Datos.** No pedimos nombre, RUT, correo ni tarjeta. La voz no se graba. Diseñamos la página según
> la nueva ley de datos personales, la 21.719, que empieza a regir en octubre de 2027.
>
> **Viabilidad.** Solo leemos páginas de producto de tiendas que lo permiten, sin saltar bloqueos. La
> voz cuesta 8 centavos de dólar por minuto, y buscar escribiendo no cuesta nada. Quien paga no es la
> persona mayor: son las cajas de compensación, los municipios y la comisión de las tiendas.
>
> **Uso de IA.** Lo declaramos: Claude Code escribió el código, ElevenLabs da la voz y un modelo de
> Google escribe las respuestas. La IA no inventa precios: solo puede leer nuestra revisión. Y si no
> sabe, dice que no sabe.»

## 4:30 a 5:00 · Cierre

> «Lo que falta lo decimos: hoy comparamos precios, y el despacho todavía lo calcula cada tienda. Ese
> es nuestro siguiente paso.
>
> Rosa no necesita que alguien compre por ella. Necesita que alguien le explique, con calma y en su
> idioma, dónde conviene. Y después, decidir ella.
>
> Gracias.»

---

## Preguntas probables del jurado

| Pregunta | Respuesta corta y honesta |
|---|---|
| ¿En qué se diferencia de Knasta o SoloTodo? | Ellos comparan precios para quien ya sabe comprar. Nosotros acompañamos a quien no compra sola: voz chilena, máximo 3 opciones, una explicación por opción y el camino hasta la tienda. |
| ¿Es legal leer los precios? | Leemos solo páginas de producto de tiendas cuyo `robots.txt` lo permite, sin saltar bloqueos, y guardamos solo nombre, precio, enlace y hora. Los términos de las tiendas reservan sus datos: para un producto real, el camino son los programas de afiliados y los acuerdos. No tenemos alianzas hoy. |
| ¿Los precios son en vivo? | No. Son de una revisión guardada, con fecha y hora a la vista. La página pide confirmar el precio en la tienda. |
| ¿Incluye el despacho? | Todavía no. Las tiendas lo calculan según la comuna. La página lo avisa y enseña a mirar el total antes de pagar. |
| ¿Cómo se paga? | En la tienda, con el medio que la persona ya usa. No guardamos tarjetas ni saldo. No usamos gift cards: son el medio favorito de los estafadores. |
| ¿Qué pasa con la voz? | Viaja a ElevenLabs solo si la persona enciende el micrófono. No se graba. La conversación escrita se borra en 1 día. |
| ¿Y si Javiera se equivoca? | No puede inventar precios: los lee de nuestra revisión. Si no tiene el dato, lo dice. Y no puede pagar ni abrir la tienda. |
| ¿Lo probaron con personas mayores? | Decir la verdad: cuántas personas, qué resultó y qué cambiamos. |
| ¿Cumple WCAG? | La usamos como referencia y probamos contraste, teclado y pantallas angostas. No tenemos una auditoría externa. |
| ¿Tienen alianza con Falabella? | No. Enlazamos a su página pública, igual que a Paris y Sodimac. |
