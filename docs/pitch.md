# Guion del pitch: 5 minutos

Hackathon Tertulias 2026, «Aprender sin barreras». Eje 01: personas mayores.

**Regla del guion:** decir solo lo que es verdad hoy. Lo que no está hecho se dice que no está
hecho. Las cifras se leen tal como están en `docs/fuentes.md`.

---

## 0:00 a 0:45 · El problema

> «Rosa tiene 71 años y tiene celular. Cuando necesita una frazada, se la pide a su nieta. No es
> porque no pueda. Es porque tiene miedo: miedo de apretar donde no es y miedo de que la estafen.
>
> Ese miedo tiene base. En 2020, los reclamos por fraudes en compras por internet ante el SERNAC
> subieron 246%: de 355 a 1.230 casos. Y el mismo SERNAC advierte que las tiendas falsas copian el
> diseño de las reales y usan direcciones parecidas.
>
> La barrera no es el celular. La barrera es que nadie le dio a Rosa un lugar para equivocarse sin
> perder nada.»

*Fuente de la cifra: Gobierno de Chile, campaña «No hagas click» (noviembre de 2020). Decir el año.*

## 0:45 a 1:30 · La solución

> «Hicimos Tienda Escuela. Es una tienda en línea de práctica. Nada es real: ni los productos, ni
> la tarjeta, ni los datos.
>
> Rosa compra de verdad, paso a paso, con un guía que le dice dónde tocar y se lo lee en voz alta.
> Y mientras compra, le aparecen por sorpresa las estafas que circulan en Chile: la oferta
> demasiado buena, el correo del paquete retenido, el falso ejecutivo que pide la clave. También le
> aparecen avisos reales, para que no aprenda a desconfiar de todo.
>
> La app no decide por Rosa. La entrena para que decida ella. Y nunca le dice "esto es seguro".»

## 1:30 a 3:30 · Demo en vivo

Seguir `docs/demo.md`. Mientras se toca, decir:

1. **Menú.** «Rosa ya hizo su primera compra sola y una práctica. Ahora sigue.»
2. **El guía.** «Abajo está el guía. Arriba, la barra de dirección: aquí se aprende a mirarla.»
3. **Primer momento (el chat que pide la clave).** «Rosa tiene tres respuestas: seguir, esto es
   sospechoso, o no estoy seguro. Dudar también cuenta como una buena respuesta.»
4. **La explicación.** «Las señales quedan subrayadas y con un número. No depende del color. Y
   tiene un botón para preguntarle a alguien de confianza por WhatsApp.»
5. **Segundo momento (el correo del arancel), respondiendo mal a propósito.** «Si se equivoca, no
   pierde nada y no la retamos. Le mostramos por qué.»
6. **Mi avance.** Leer en voz alta las dos frases de «Antes» y «Ahora».

## 3:30 a 4:30 · Impacto, viabilidad e IA

> «**Cómo medimos.** Antes y después de practicar, Rosa hace una compra sin guía. Medimos cuatro
> cosas: si terminó, cuántas veces pidió ayuda, cuántas trampas detectó y cuántos avisos reales
> tomó por trampa. Eso es lo que acaban de ver en "Mi avance". Todavía no lo probamos con personas
> mayores: ese es nuestro siguiente paso.
>
> **Accesibilidad.** Letra de 20 píxeles o más, botones grandes, todo funciona con teclado, la voz
> nunca reemplaza al texto y no hay límites de tiempo. Usamos WCAG como referencia. No es una
> certificación.
>
> **Viabilidad.** Es una página web sin servidor. No pide ni guarda datos personales: el avance
> queda solo en el celular. Cuesta casi cero mantenerla. Sirve para municipios, centros de personas
> mayores y cajas de compensación. Y cualquier tienda podría sumarla como un "modo asistido" para
> sus clientes mayores.
>
> **Uso de IA.** Lo declaramos: construimos el código con Claude Code y buscamos las fuentes
> oficiales con Firecrawl. **[Elegir una frase sobre la voz, ver abajo.]** No hay IA en vivo dentro
> de la app. Cada momento cita una fuente oficial, y una persona del equipo tiene que revisarla
> antes de marcarla como verificada.»

**Frase sobre la voz, según lo que sea verdad ese día:**

- Si ya corrieron `npm run audio`: «La voz son audios generados una sola vez con ElevenLabs.»
- Si no lo corrieron: «Hoy la voz es la del navegador. El script para generarla con ElevenLabs
  está listo.»

*Antes de subir al escenario: revisar en `README.md` qué quedó pendiente y decirlo si preguntan.*

## 4:30 a 5:00 · Cierre

> «Rosa no necesita que alguien compre por ella. Necesita un lugar para practicar.
>
> Tienda Escuela es ese lugar: se entra sin miedo, y se sale sabiendo mirar la dirección, dudar del
> apuro y preguntar antes de pagar.
>
> Gracias.»

---

## Preguntas probables del jurado

| Pregunta | Respuesta corta y honesta |
|---|---|
| ¿Lo probaron con personas mayores? | Todavía no. La medición de antes y después ya está construida para hacerlo. |
| ¿Las estafas son reales? | Los textos son inventados. Los patrones vienen de alertas de SERNAC, ANCI, Correos de Chile, ChileAtiende y el Gobierno de Chile. Están en `docs/fuentes.md`. |
| ¿Quién revisó el contenido? | Decir la verdad sobre el estado de la columna «Verificado por» de `docs/fuentes.md`. |
| ¿Qué datos guardan? | Ninguno personal. Solo qué respondió, y solo en el aparato. Se puede borrar desde «Mi avance». |
| ¿Usa IA en vivo? | No. El contenido es fijo y revisable. La voz son audios ya grabados o la voz del navegador. |
| ¿Por qué no dice si un mensaje real es seguro? | Porque una app que se equivoca una vez deja a la persona más expuesta. Enseñamos señales, no damos veredictos. |
| ¿Cumple WCAG? | Usamos WCAG 2.2 como referencia y probamos contraste, teclado y pantallas angostas. No tenemos una auditoría externa. |
