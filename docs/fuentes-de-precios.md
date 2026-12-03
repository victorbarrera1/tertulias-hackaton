# De dónde salen los precios, tienda por tienda

Versión del 3 de diciembre de 2026. Las reglas de la captura están en `scripts/price-policy.json` y
las aplica `scripts/lib/captura.mjs`. Este documento dice, por tienda, cuándo se revisaron sus reglas,
qué rutas se pueden leer y con qué base se usan los datos.

**Lo más importante:** un `robots.txt` que permite leer **no es una licencia comercial**. Dice qué
puede visitar un robot. No autoriza a reutilizar los precios en un producto. Para un producto real, el
camino son los programas de afiliados o un acuerdo con cada tienda. **Hoy no tenemos ninguno.**

## Cómo llega un precio a la página

1. Una persona del equipo corre `npm run prices`. Nadie más lo dispara.
2. El script lee el `robots.txt` de cada tienda y visita, una vez, las páginas de producto anotadas en
   `scripts/price-sources.json`.
3. Guarda en `src/data/precios.json`: el nombre que publica la tienda, el vendedor si la página lo
   publica, el precio para cualquier medio de pago, la dirección de la página y la hora.
4. La página y Javiera leen ese archivo. **Una pregunta de una persona nunca dispara una captura ni
   una visita a una tienda.** Lo comprueba `tests/captura.test.ts`: ni `src/` ni `api/` conocen a
   Firecrawl.

## Tiendas

| Tienda | Estado | Reglas revisadas | Rutas que se leen | Límite por corrida | Base para usar los datos |
|---|---|---|---|---|---|
| **Falabella** (`www.falabella.com`) | Se captura | 2 de diciembre de 2026 (`docs/investigacion-viabilidad.md`) | Solo fichas de producto: `/falabella-cl/product/<número>/…` | 8 páginas, 7 segundos entre visitas | Precio y nombre publicados en la ficha. Sus términos de uso reservan los contenidos y las bases de datos: **uso de prueba, no comercial**. Para un piloto: su programa de afiliados («Creators F») o un acuerdo |
| **Paris** (`www.paris.cl`) | Se captura | 2 de diciembre de 2026 | Solo fichas de producto: `/<nombre>-<código>.html` | 8 páginas, 7 segundos entre visitas | Precio y nombre publicados en la ficha. **Sus términos de uso no se han revisado.** Uso de prueba, no comercial |
| **Sodimac** (`www.sodimac.cl`) | **En pausa: no se visita** | Sin fecha: sus reglas no se han podido verificar | Ninguna, mientras dure la pausa | 0 | Pendiente. Los precios de Sodimac que hay en `precios.json` son de la captura del 2 de diciembre de 2026, anterior a la pausa. En la próxima captura salen del catálogo, hasta verificar sus reglas |

Fuera desde el principio: Ripley, Lider y Hites (sus reglas no permiten leer fichas a robots de IA o
no se revisaron) y Mercado Libre (solo por su API oficial, que no está conectada).

Para sacar a Sodimac de la pausa: leer su `robots.txt`, confirmar que permite las fichas de producto
al robot que visita, anotar la fecha en `robotsReviewed` y poner `paused` en `false` en
`scripts/price-policy.json`. Una prueba impide capturar en una tienda sin fecha de revisión.

## Qué hace el script cuando una tienda dice que no

| Qué pasa | Qué hace el script |
|---|---|
| El `robots.txt` no se puede leer, responde algo que no es 200, o no es un `robots.txt` | Suspende esa tienda. No visita ninguna página |
| El `robots.txt` no permite la ruta al robot que visita | Suspende esa tienda |
| La tienda responde 401, 403 o 451 | Suspende esa tienda por el resto de la corrida |
| La página es un captcha o un bloqueo | Suspende esa tienda |
| La tienda o Firecrawl responden 429 | Espera lo que diga `Retry-After` (un minuto si no lo dice) y reintenta **una** vez. Si se repite, o si pide esperar más de 2 minutos, suspende esa tienda |
| La página no existe (404) o no tiene stock | Ese producto queda sin precio. Puede usar la dirección alternativa anotada, que es otro producto parecido |
| Ya hay una captura corriendo | No parte otra (`scripts/.captura.lock`) |

**Después de un bloqueo no se prueba otra dirección, otra ruta ni otro proxy.** El script usa siempre
el modo básico de Firecrawl, sin evasión. Las pruebas de estas reglas usan respuestas de ejemplo: no
visitan ninguna tienda.

## Qué se muestra de cada precio

En la pantalla de la opción, «Ver detalle» muestra: el modelo, dónde se publicó, la dirección de la
página (como texto: nadie sale de la app), el precio, las condiciones y la fecha de la revisión.

- **Mismo producto o modelo parecido.** Cada tienda publica su propio modelo. Si los nombres no son
  iguales, la página y Javiera dicen «son modelos parecidos, no el mismo producto».
- **Qué se promete.** «Es el menor precio publicado entre las opciones que tengo. Falta confirmar el
  despacho.» Nunca «el mejor precio del mercado» ni «el más barato de Chile».
- **El despacho.** Ninguna de las tiendas publica el despacho en la ficha. Los $3.990 que suma la
  compra de prueba son un **despacho de prueba de la demostración**, no la tarifa de ninguna tienda.
  Así se rotula en pantalla y así lo dice Javiera.
- **La fecha.** Los precios no son en vivo. Cada uno muestra cuándo se revisó.
- **El vendedor.** La captura actual no guardó el nombre del vendedor. Las tiendas también publican
  productos de otros comercios. Desde ahora el script lo guarda cuando la página lo publica.

## El script de investigación (`npm run research`)

Busca fuentes con Firecrawl para los documentos del equipo. No tiene relación con los precios.

- **Gasto:** a lo más 40 créditos y 12 consultas por corrida (`RESEARCH_MAX_CREDITS`,
  `RESEARCH_MAX_QUERIES`). Al llegar al tope, se detiene y lo dice.
- **Páginas completas:** quedan en `research/raw/`, que no va a git. Se borran solas a los 7 días, al
  empezar la corrida siguiente. `npm run research -- --purge` las borra todas de inmediato.
- En `research/sources.json` quedan solo el título, la dirección y 2 o 3 frases de cada fuente.
