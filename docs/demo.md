# Guía de la demo

Recorrido exacto para mostrar en vivo, y qué hacer si algo falla. Dura cerca de 2 minutos.

**Estado al 2 de diciembre, 23:00:** la conversación con Javiera está comprobada por escrito, con el
agente real. La voz con micrófono todavía no se probó en un celular ni en un notebook: el entorno de
desarrollo no tiene micrófono. **Pruébela antes que nada.**

## Antes de subir (10 minutos antes)

1. Abra la página en el aparato de la demo y dé permiso al micrófono una vez.
2. Haga una conversación completa con Javiera. Si se corta o no conecta, use el plan B.
3. Suba el volumen. Cierre otras pestañas que usen el micrófono.
4. Deje abierta una segunda pestaña con la página, por si hay que recargar.
5. Tenga a mano el video de respaldo.

## Recorrido

| Paso | Qué tocar o decir | Qué se ve |
|---|---|---|
| 1 | Abrir la página. | Un solo botón grande, «Hablar con Javiera», y el enlace «Prefiero escribir». |
| 2 | Tocar **«Hablar con Javiera»**. | Un aviso corto, sin deslizar: «Hablar con la agente Javiera». |
| 2b | Tocar **«Escuchar las instrucciones»**. | Javiera lee el aviso. Al terminar el audio, aparece sola la pregunta «¿Empezamos?». |
| 3 | Tocar **«Sí, hablar con la agente»**. | Arriba: «Escuchando. El micrófono está encendido.» Javiera saluda: «¿Qué le gustaría buscar?». |
| 3b | Preguntar: **«¿Qué tienen?»**. | Javiera nombra las 5 categorías. La pantalla no cambia. |
| 4 | Decir: **«Ando buscando un hervidor barato»**. | La pantalla cambia sola a las 3 opciones. Javiera dice la más barata y por qué conviene. |
| 5 | Decir: **«La primera, y guíeme para pagar»**. | Javiera lee el resumen y abre la guía para comprar, con el primer paso. |
| 5b | Tocar **«Practicar primero en la tienda de prueba»**. | La tienda de prueba del equipo: carro, despacho, total y un pago de prueba. En el pago, el micrófono se apaga. |
| 5c | Tocar **«Confirmar el pago de prueba»** y después **«Terminar la práctica»**. | El comprobante de prueba. Vuelve a la guía. |
| 6 | Mostrar el botón **«Abrir la tienda»** y tocarlo. | Se abre la página real de la tienda en otra pestaña. La conversación termina sola y el micrófono se apaga. |
| 7 | Volver, tocar **«Inicio»**, **«Prefiero escribir»**, escribir **«hervidor»** y tocar **«Buscar»**. | La misma comparación, sin voz y sin enviar nada fuera del aparato. |

Frases que también sirven: «¿Cuánto cuesta una estufa?», «Busco audífonos», «Tengo 20 lucas para un
hervidor». Si se le dice un RUT, Javiera responde «No necesito ese dato».

## Si algo falla

| Problema | Qué hacer |
|---|---|
| Javiera no conecta. | La página lo dice y sigue funcionando. Busque escribiendo (paso 7). Diga: «la voz es un extra; todo funciona sin ella». |
| La conversación se corta al empezar. | Abra la página con `?conexion=websocket` al final de la dirección y pruebe de nuevo. |
| El navegador no da el micrófono. | Toque **«Escribirle a Javiera, sin micrófono»**, o busque escribiendo. |
| No hay wifi. | Use el plan B. |
| Nada funciona. | Muestre el video de respaldo. |

## Plan B: sin internet

La búsqueda por texto, la comparación y el resumen funcionan sin internet, porque los precios están
guardados dentro de la página. Javiera no funciona sin internet.

```bash
npm run build && npx vite preview
```

Abra `http://localhost:4173`. Para que Javiera funcione en este modo se necesita internet y el
archivo `.env` con las claves.

## Para probar sin micrófono

Toque «Prefiero escribir» y, bajo el buscador, «Escribirle a la agente, sin micrófono». La
conversación es la misma, por escrito. El mensaje también viaja a ElevenLabs.

## Prueba con personas mayores (jueves, 7:00 a 9:00)

1. Abra la página con `?equipo` al final de la dirección y toque **«Hoja de prueba (equipo)»**, al final.
2. Explique a la persona que se prueba la página y no a ella, que no se anota su nombre y que puede
   parar cuando quiera. Marque la casilla solo si acepta.
3. Abra la portada y pregunte solo: «¿Qué productos puede comparar aquí?». Observe si la persona lo
   descubre sola. Después diga la tarea: «Busque un hervidor y llegue a la tienda donde cuesta menos».
   No ayude, y anote en qué paso pide ayuda.
4. Si la persona le pide ayuda, toque **«Anotar ayuda»** en la franja de arriba y ayude lo mínimo.
5. El intento termina solo cuando la persona toca «Ir a la tienda». Si no llega, toque **«Terminar»**.
6. Repita con la misma persona: es el segundo intento.
7. Al final toque **«Copiar el resultado como texto»** y péguelo en el punto 3 de `docs/one-pager.md`.
