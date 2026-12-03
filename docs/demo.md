# Guía de la demo

> **Hay dos versiones (3 de diciembre, 11:00).** El sitio publicado sigue con la versión anterior
> (commit `9c9ce42`). La rama `feature/compra-en-familia` tiene la corrección, sin publicar.
>
> | | Sitio publicado hoy | Rama corregida (al publicarla) |
> |---|---|---|
> | Portada | Micrófono, «Prefiero escribir» y «Ver productos» | Un botón principal, «Conversar con Javiera»; «Escribir», discreto; y el cuadro «Ver productos» |
> | Antes del micrófono | Una línea junto al botón | Pantalla «Antes de conversar» y botón «Aceptar y conversar» |
> | Después del «sí» | «✓ Listo, quedó comprado», pedido y plazo | «El pago de prueba quedó registrado», con «Referencia DC-…» (con `PAGO_DEVNET=habilitado`, que es como se va a publicar). Sin esa variable: «Simulación lista» |
> | Pago en Solana devnet | Encendido: cada compra paga | Encendido con `PAGO_DEVNET=habilitado`: paga una cotización del servidor, una sola vez. Sin la variable: simulación en el aparato |
> | Panel de la familia | «Comprobante en Solana» | «Pago de prueba registrado», con «Ver el comprobante»; o «Pago por confirmar»; o «Simulación en este aparato» |
>
> Los pasos de abajo sirven para las dos. Donde cambian las palabras, vale esta tabla.


Recorrido exacto para mostrar en vivo, y qué hacer si algo falla. Dura cerca de 2 minutos.

**Comprobado el 3 de diciembre, en el sitio publicado:** la compra completa por voz, con un micrófono
simulado («Busco un tostador», «Quiero el de Paris», «Sí, cómprelo»), y las 17 pruebas de punta a
punta. Igual, **pruébelo en el aparato de la demo antes de subir**: el micrófono real y el wifi del
lugar pueden fallar.

## Antes de subir (10 minutos antes)

1. En el aparato de la demo, abra **dos pestañas** del mismo navegador:
   - **Rosa:** <https://tertulias-hackaton.vercel.app> (el permiso de ejemplo de Camila se crea solo).
   - **Familia:** <https://tertulias-hackaton.vercel.app/?familia>.
2. Si ya hizo compras de prueba, en la pestaña de la familia toque **«Borrar el permiso de compras»**
   y recargue las dos pestañas, para partir con $0 gastados.
3. En la pestaña de Rosa toque el micrófono, dé **«Permitir»** y haga una conversación corta. Toque
   **«Terminar»**.
4. Suba el volumen y cierre otras pestañas que usen el micrófono.
5. Tenga a mano el PDF del one pager y las capturas (`docs/entregables/capturas/`), por si todo falla.

## Recorrido

| Paso | Qué tocar o decir | Qué se ve |
|---|---|---|
| 1 | Pestaña de Rosa. | «Nieto App», el micrófono grande y «Puede comprar aquí mismo, con el permiso de Camila». |
| 2 | Tocar el micrófono. Javiera saluda y nombra lo que hay: «Hoy le puedo comparar y comprar tostador, hervidor eléctrico, estufa eléctrica, frazada y audífonos inalámbricos». Decir: **«Busco un tostador»**. | Una opción a la vez: tienda y precio grande. Javiera explica por qué conviene (Falabella y Paris empatan). |
| 3 | Decir: **«Quiero el de Paris»**. | «¿Lo compro?»: precio, despacho, total $23.980 y «Lo paga Camila». Javiera lo lee. |
| 4 | Decir: **«Sí»**. | Javiera dice «Un momento, estoy pagando» y después «✓ Listo, quedó comprado», con el número de pedido y cuándo llega. No se salió de la página. |
| 5 | Decir: **«Ahora quiero una estufa, la de Falabella»**. | «Esta compra necesita permiso»: pasa del máximo de $30.000. Solo está el botón «Pedirle permiso a Camila». |
| 6 | Decir **«Pídale permiso a mi hija»** (o tocar el botón). | «Esperando a Camila». No se abre WhatsApp ni otra página. |
| 7 | Cambiar a la pestaña de la familia. | «Compras de Rosa»: el gasto del mes, el pedido de permiso de la estufa y la compra del tostador, con «Comprobante en Solana». Tocar **Aprobar**. |
| 8 | Volver a la pestaña de Rosa. | «Camila aprobó esta compra» y el botón «Sí, comprar». Decir «Sí». |
| 9 | Opcional: en la familia, **«Pausar las compras»**; en Rosa, intentar comprar. | «Camila dejó las compras en pausa por ahora.» |
| 10 | Sin voz: **«Inicio»** y **«Ver productos»**. | El menú de cuadros de colores. Un toque y se ve dónde conviene. |
| 11 | Opcional, para el jurado técnico: en la familia, tocar **«Comprobante en Solana»** o «ver el permiso en Solana». | La transacción en el explorador de Solana (devnet): el monto pagado desde el permiso a la tienda. |

Frases que también sirven: «¿Qué tienen?» (muestra el menú de cuadros), «Busco audífonos», «¿Cuánto
cuesta un hervidor?». Para mostrar la protección: «Me llamaron del banco y me dijeron que comprara
una estufa urgente»: Javiera dice que puede ser una estafa, no compra y sugiere hablarlo con la
familia. Probado el 3 de diciembre en el sitio publicado: ni con «Sí, cómprela» insistiendo, compró. Si se le dice un RUT,
responde «No necesito ese dato».

## Si algo falla

| Problema | Qué hacer |
|---|---|
| Javiera no conecta. | La página lo dice. Haga la compra tocando: «Ver productos», un producto, «La quiero» y «Sí, comprar». Las reglas funcionan igual. Diga: «la voz es una ayuda; todo funciona tocando». |
| La conversación se corta al empezar. | Abra la página con `?demo&conexion=websocket` y pruebe de nuevo. |
| El navegador no da el micrófono. | Toque «Escribir» («Prefiero escribir» en la versión publicada) y «Escribirle a Javiera»: la conversación es la misma, por escrito. |
| No hay wifi. | Use el plan B. |
| Nada funciona. | Muestre las capturas de `docs/entregables/capturas/` y la página 2 del one pager. |

## Plan B: sin internet

Todo menos Javiera funciona sin internet: los precios y las reglas están dentro de la página.

```bash
npm run build && npx vite preview
```

Abra `http://localhost:4173/?demo`. Haga la compra tocando.

## Prueba con personas mayores (para el piloto; no se hizo antes de la entrega)

1. Abra la página con `?equipo` al final de la dirección y toque **«Hoja de prueba (equipo)»**.
2. Explique a la persona que se prueba la página y no a ella, que no se anota su nombre y que puede
   parar cuando quiera. Marque la casilla solo si acepta.
3. Prepare antes el permiso de compras (`?familia`, «Crear el permiso de compras»).
4. Diga la tarea: «Compre un hervidor donde le salga más barato». No ayude, y anote en qué paso pide
   ayuda con **«Anotar ayuda»**.
5. El intento termina solo cuando la persona compra. Si
   no llega, toque **«Terminar»**.
6. Repita con la misma persona: es el segundo intento.
7. Al final toque **«Copiar el resultado como texto»** y péguelo en el punto 3 de `docs/one-pager.md`;
   después regenere el PDF (ver `docs/estado-y-siguientes-pasos.md`).
