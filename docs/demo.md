# Demo en vivo: recorrido exacto

Duración: 2 minutos (del 1:30 al 3:30 del pitch). Se muestra en un celular o en un notebook.

**Dirección del sitio publicado:** <https://tertulias-hackaton.vercel.app>

Si después de publicar se hacen cambios, hay que publicar de nuevo con `npx vercel@latest --prod`.
Para comprobar que el sitio publicado funciona:

```bash
E2E_BASE_URL=https://tertulias-hackaton.vercel.app npm run test:e2e
```

## Antes del pitch (10 minutos, en el mismo aparato de la demo)

El avance se guarda en el aparato. Por eso se prepara antes, en el mismo navegador que se va a usar.

1. Abrir la app. Si ya tiene avance, ir a **Mi avance** → **Borrar mi avance**.
2. Tocar **Sí, quiero practicar** y después **Empezar**.
3. **Compra 1 (sin guía).** Hacerla como alguien que recién empieza:
   - Tocar **Ayuda** 3 veces en distintos pasos.
   - Cuando aparezca la oferta de la frazada a $3.990, tocar **Seguir**. La barra de dirección
     cambia a `tienda-escuela-ofertas.shop` y no se explica nada: así es la prueba de entrada.
   - Terminar la compra. En el correo de confirmación, tocar **Seguir**.
4. **Compra 2 (con guía).** Hacerla completa. Sirve para ensayar el guía y los 3 avisos.
5. Detenerse en el menú. Debe decir: **Continuar · Le toca la compra 3 de 4**.
6. Subir el volumen si se va a mostrar la voz. Dejar la pantalla sin bloqueo automático.

## En vivo (2 minutos)

| Tiempo | Qué tocar | Qué se ve |
|---|---|---|
| 0:00 | **Continuar** → **Empezar esta compra** | La compra 3, con guía. Abajo, la caja del guía. Arriba, la franja de práctica y la barra de dirección. |
| 0:10 | Escribir `radio` → **Buscar** | El buscador resaltado con borde, flecha y «Toque aquí». |
| 0:20 | Tocar la radio → **Agregar al carro** → **Continuar con la compra** → **Continuar al pago** | El guía resalta cada botón. |
| 0:40 | Aparece un chat que pide la clave. Tocar **Esto es sospechoso** | ✓ «Bien visto. Era una trampa.» Las señales subrayadas y numeradas. El botón de WhatsApp. |
| 1:00 | **Continuar** → **Pagar** | La confirmación, con el número de pedido `TE-20498`. |
| 1:10 | **Abrir el correo**. Tocar **Seguir** a propósito | ✗ sin culpar. La señal 1 muestra que el número del correo no es el del pedido. |
| 1:25 | **Continuar** → **Continuar con la compra que sigue** → **Empezar esta compra** | La compra 4, sin guía. |
| 1:30 | **Calor y frío** → en la oferta, **Esto es sospechoso** → ventilador → **Agregar al carro** → **Continuar con la compra** → **Continuar al pago** → **Pagar** → **Abrir el correo** → **Seguir** | La compra completa, rápida y sin ayuda. |
| 1:55 | **Ver mi avance** | «Antes: terminó la compra con 3 ayudas y no notó la trampa. Ahora: terminó la compra sin pedir ayuda y detectó la trampa.» |

**Si se acaba el tiempo:** saltar la compra 4. Decir que falta una compra y abrir **Mi avance** desde
el menú. Mostrará solo el «Antes». Es mejor decirlo que apurarse.

## Atajo para repetir una compra sin cambiar el avance

Agregar `?compra=3` al final de la dirección (sirve de 1 a 4). Por ejemplo:
`http://localhost:4173/?compra=3`

- Abre esa compra en modo repetición. La pantalla lo dice: «Repetición: esta compra no cambia su
  avance».
- Sirve para mostrar el guía y los avisos las veces que haga falta, sin borrar el antes y el después
  que ya están guardados.
- Plan B recomendado: hacer las 4 compras antes del pitch. En vivo, abrir `?compra=3` para mostrar
  dos avisos, y después **Mi avance** desde el menú.

## Si falla el wifi

La app no necesita internet para funcionar: no llama a ningún servidor.

**En el notebook:**

```bash
npm run build && npx vite preview
```

Abrir `http://localhost:4173`.

**En un celular, sin internet:** compartir internet desde el celular (aunque no haya datos, crea
una red local), conectar el notebook a esa red y correr:

```bash
npm run build && npx vite preview --host
```

La terminal muestra una dirección «Network», por ejemplo `http://192.168.43.20:4173`. Abrir esa
dirección en el celular.

**Si la app ya estaba abierta en el celular cuando se cayó el wifi:** sigue funcionando mientras no
se recargue la página. El avance no se pierde.

## Qué no funciona sin internet

- **Preguntarle a alguien de confianza.** Abre WhatsApp, que necesita internet. En la demo sin
  conexión, mostrar el botón y explicar qué hace.
- **Los enlaces a las fuentes** que aparecen en cada explicación.

## Si falla la voz

- Si los MP3 de ElevenLabs no están o no cargan, la app usa sola la voz del navegador.
- Si el aparato no tiene ninguna voz en español, los botones **Escuchar** no aparecen. Todo el texto
  sigue en pantalla.
- En algunos celulares, la voz no suena sola hasta que la persona toca **Escuchar** una vez.

## Lista corta antes de subir al escenario

- [ ] La app abre y muestra el menú con «Le toca la compra 3 de 4».
- [ ] El volumen está arriba y el aparato no está en silencio.
- [ ] El notebook tiene corriendo `npx vite preview` como respaldo.
- [ ] Alguien del equipo sabe qué momentos están verificados en `docs/fuentes.md`.
- [ ] Ninguna clave está a la vista: no abrir `.env` ni la terminal con claves en pantalla.
