# Protección de datos personales en Nieto App

Versión 2.0, del 3 de diciembre de 2026. Describe la versión «Compra en familia» del prototipo, tal
como está en el código. No es una certificación ni un consejo legal: orienta al equipo. La sección 8
lista lo que debe revisar una persona con formación jurídica antes de un piloto con personas reales.

## 1. Qué ley rige

| Norma | Estado | Qué significa aquí |
|---|---|---|
| **Ley 19.628**, sobre protección de la vida privada | **Vigente hoy.** | Es la que rige el prototipo. Pide informar y contar con autorización para tratar datos personales, y da derecho a pedir información, corrección y eliminación. |
| **Ley 21.719**, que reforma la 19.628 | Publicada. **Todavía no rige.** | Crea la Agencia de Protección de Datos Personales, trata la voz como dato biométrico cuando sirve para identificar, y exige consentimiento libre, informado, específico y previo. El prototipo se diseña mirando esta ley, para no rehacerlo después. |
| **Ley 21.855** | Fijó la entrada en vigor general de la Ley 21.719 para el **15 de octubre de 2027**. | Hasta esa fecha, las obligaciones y la Agencia de la ley nueva no son exigibles. La app no debe decir que «cumple la Ley 21.719» como si ya rigiera. |

Texto de la Ley 21.719 en la Biblioteca del Congreso: <https://www.bcn.cl/leychile/navegar?idNorma=1209272>.
La fecha de la Ley 21.855 se anotó el 3 de diciembre de 2026: hay que confirmarla en el texto oficial
antes de citarla en un documento público (ver sección 8).

## 2. Qué datos usa esta versión, y dónde quedan

Hay tres lugares distintos. La página «Privacidad» de la app los explica por separado.

### 2.1 En el aparato de la persona (no sale del navegador)

| Dato | Para qué | Clave en `localStorage` |
|---|---|---|
| Reglas de la familia de ejemplo: dos nombres **inventados** (por defecto «Rosa» y «Camila»), el parentesco, el monto del mes, el máximo por compra, las tiendas y la pausa | Revisar cada compra de prueba | `compra-en-familia:v1` |
| Operaciones de prueba: producto, tienda, montos, fecha, estado del pago y referencia | Mostrarle a la persona y a la familia qué pasó | `compra-en-familia:v1` |
| Solicitudes de permiso y su respuesta | Pedir y aprobar una compra dentro de la app | `compra-en-familia:v1` |
| Hoja de prueba del equipo: rango de edad, tiempo, ayudas. **Sin nombres** | Medir la prueba con personas | `comparador-voz:v1` |
| Un identificador al azar del navegador | Que una cotización de pago solo se use desde donde se pidió | `nieto-app:sesion` |
| La fecha en que se aceptó el aviso de Javiera | No repetir el aviso | `nieto-app:aviso-voz` |

- La página pide usar **nombres inventados** en el formulario de la familia. Si alguien escribe un
  nombre real, queda solo en ese navegador.
- Es una «familia de ejemplo en este aparato»: funciona entre dos pestañas del mismo navegador, no
  entre dos teléfonos. La pantalla de la familia lo dice antes de configurar y antes de aprobar.
- Buscar escribiendo se hace en el aparato: no envía nada a nadie.

### 2.2 Lo que reciben los proveedores de voz (solo si la persona acepta usar a Javiera)

| Proveedor | Qué recibe | Dónde |
|---|---|---|
| **ElevenLabs** (agente de voz) | El audio de la voz mientras se conversa, o el mensaje escrito. La conversación en texto. Las respuestas de las herramientas de la página y el aviso de qué pantalla ve la persona | Estados Unidos |
| **Google** (modelo Gemini 3.5 Flash, que ElevenLabs usa para escribir las respuestas) | La conversación en texto y las respuestas de las herramientas | Estados Unidos |
| **Vercel** (aloja la página y las funciones) | La dirección IP y los registros técnicos de cada visita | Estados Unidos |

**Lo que la página le envía a la voz, y lo que no:**

- Las herramientas (`src/lib/voiceTools.ts`) y el aviso de pantalla (`sendContextualUpdate`, armado en
  `src/App.tsx`) envían: el producto, el modelo, la tienda, los precios, el total, el id de la
  propuesta, el estado del pago y la referencia de la operación (`DC-1234`).
- **No envían nombres.** La familia es siempre «su familiar». Una prueba lo comprueba
  (`tests/familia.test.ts`: las respuestas no contienen los nombres del permiso).
- No envían el identificador del navegador, la dirección IP ni nada de la hoja de prueba.
- **Un filtro después de transcribir no evita que el proveedor reciba el audio.** La página oculta en
  pantalla un RUT, un teléfono, una tarjeta o un correo (`src/lib/privacy.ts`), y los quita de un
  mensaje escrito antes de enviarlo. Pero si la persona los dice en voz alta, ElevenLabs ya los
  recibió. Por eso el aviso pide «No diga datos personales» y Javiera no los pide ni los repite.

**Ajustes del agente, verificados el 3 de diciembre de 2026 a las 10:20** con la API de ElevenLabs
(`GET /v1/convai/agents/agent_4401m8x2f7fmeb18ta2tpvcphm4n`, campo `platform_settings.privacy`):

| Ajuste | Valor | Qué significa |
|---|---|---|
| `record_voice` | `false` | El audio no se graba |
| `delete_audio` | `true` | Si hubiera audio, se borra |
| `retention_days` | `1` | La conversación en texto se guarda 1 día |
| `delete_transcript_and_pii` | `false` | No hay borrado automático de datos personales dentro del texto: depende de la retención de 1 día |
| `zero_retention_mode` | `false` | No está en modo sin retención |
| Dominios permitidos | El sitio publicado, `localhost:5173` y `localhost:4173` | Otro sitio no puede usar el agente |

Los plazos que promete la app («se guarda 1 día») salen de esta tabla. Si alguien cambia el agente o
se usa otro, hay que verificar de nuevo antes de mantener el texto. No se verificó qué guarda Google
ni por cuánto tiempo: depende del contrato de ElevenLabs con Google (ver sección 8).

### 2.3 Lo que queda público (Solana, red de prueba «devnet»)

- **Hoy, por defecto, nada.** El servidor no firma pagos (`PAGO_DEVNET` apagado) y cada operación es
  una simulación en el aparato.
- Si el equipo enciende el pago de prueba, cada pago deja en una red pública: el monto, la dirección
  de prueba de la tienda, un hash del producto, un hash de la propuesta y la hora. **Sin nombres ni
  datos de la persona.**
- Lo público no se puede borrar ni corregir. Por eso la app **no asocia nombres a referencias
  públicas**: en el panel de la familia, el comprobante es un enlace aparte; a la voz solo llega la
  referencia interna (`DC-1234`), nunca la firma de la transacción; y el hash de la propuesta se
  calcula con un id al azar del servidor, sin nada de la persona.
- Quien mire la red ve cuánto y en qué tienda, no quién. Si una familia tuviera su propio permiso en
  la cadena, sus compras quedarían agrupadas bajo esa dirección: ese es un riesgo de la versión real
  y está en la sección 8.

## 3. Cómo se informa, se obtiene y se retira la autorización

1. **Se informa antes.** La portada tiene un solo botón principal, «Conversar con Javiera». El primer
   toque no enciende nada: abre una pantalla corta, «Antes de conversar», que dice quién procesa la voz
   (ElevenLabs, en Estados Unidos), para qué (entenderle y responderle), que el audio no se graba y
   que la conversación escrita se guarda 1 día. Se puede escuchar.
2. **Se obtiene con un acto claro.** La persona toca «Aceptar y conversar». Recién entonces se carga el
   código de la asistente y el navegador pide su propio permiso para el micrófono. Antes de aceptar no
   se contacta al proveedor ni se pide el micrófono: lo comprueba `e2e/comparar-y-llegar-a-la-tienda.spec.ts`.
3. **Hay alternativa real.** «Buscar sin Javiera» y «Escribir» permiten completar todo el recorrido sin
   voz y con teclado. Si el navegador niega el micrófono, la página abre el buscador escrito.
4. **Escribirle a Javiera tiene su propio aviso**, porque ese mensaje sí viaja. Buscar escribiendo no.
5. **Se retira cuando la persona quiera.** «Terminar» y «Apagar micrófono» están siempre a la vista.
   «Borrar los datos de este aparato» olvida la aceptación: la próxima vez se muestra el aviso otra vez.
6. En el aparato queda solo la fecha de la aceptación. No queda un registro en un servidor: para un
   piloto hay que decidir si hace falta una constancia (sección 8).

## 4. Qué borra «Borrar los datos de este aparato»

Está en «Privacidad», en la última página. Borra, en ese navegador:

- las reglas, las operaciones y las solicitudes de la familia de ejemplo (`compra-en-familia:v1`);
- la hoja de prueba del equipo (`comparador-voz:v1`, y la clave antigua `tienda-escuela:v1`);
- el identificador al azar del navegador (`nieto-app:sesion`);
- la aceptación del aviso de Javiera (`nieto-app:aviso-voz`).

**No borra:**

- lo que ya recibieron ElevenLabs y Google durante una conversación: el texto se borra solo en 1 día,
  según la configuración verificada;
- los registros técnicos de Vercel;
- un pago de prueba que haya quedado en la red pública, si el equipo encendió la firma.

Después de borrar, al abrir la página de nuevo vuelve la familia de ejemplo con sus nombres
inventados y sin operaciones, para que la demostración se pueda repetir.

## 5. Cómo ejercer los derechos sobre los demás datos

- **Responsable:** el equipo «hola mundo» de la Hackathon Tertulias 2026. Contacto:
  victor.barrera@mail.udp.cl.
- La persona puede pedir saber qué datos suyos hay, corregirlos o eliminarlos (Ley 19.628). El equipo
  no tiene cuentas ni identifica a nadie: para ubicar una conversación en ElevenLabs hace falta la
  fecha y la hora aproximada. Como el texto se borra en 1 día, lo práctico es pedirlo pronto.
- Cuando rija la Ley 21.719 habrá además portabilidad, oposición y reclamo ante la Agencia.

## 6. Reglas para el código

1. Ningún formulario pide nombre real, RUT, correo, teléfono, dirección ni tarjeta.
2. El micrófono parte apagado y no se pide antes de aceptar el aviso.
3. El estado del micrófono se ve siempre, con texto. «Terminar», «Apagar micrófono» y «Repetir» están a mano.
4. Lo que viaja a la voz no lleva nombres ni identificadores de la persona.
5. Las claves (ElevenLabs, Firecrawl, el agente de Solana) viven solo en el servidor.
6. Nada de publicidad, analítica de terceros ni cookies de seguimiento.
7. En la cadena, cuando se usa, solo van montos, direcciones de prueba y hashes.
8. Los precios guardados no traen opiniones ni datos de personas.

## 7. Riesgos que quedan

- La voz puede identificar a una persona. Aquí no se usa para eso y no se graba, pero el proveedor la
  procesa en otro país mientras dura la conversación.
- Una persona puede decir un dato personal sin querer. La app lo desaconseja; no puede impedirlo.
- Con un permiso propio por familia en una red pública, el patrón de compras de esa familia sería
  visible bajo su dirección, aunque sin nombre.

## 8. Para revisión jurídica antes de un piloto con personas reales

1. Confirmar en el texto oficial la fecha de entrada en vigor de la Ley 21.719 según la Ley 21.855.
2. Si el aviso «Antes de conversar» y el toque en «Aceptar» bastan como autorización bajo la Ley 19.628,
   y como consentimiento para un dato sensible (voz) cuando rija la Ley 21.719.
3. Si hace falta guardar una constancia de la autorización, y dónde.
4. La base para enviar datos a Estados Unidos: contratos de tratamiento de datos de ElevenLabs, de
   Google y de Vercel. No están revisados.
5. Qué conserva Google de las conversaciones y por cuánto tiempo.
6. Si las personas mayores del piloto requieren resguardos adicionales (acompañamiento, lectura del
   aviso en voz alta, autorización de un tercero cuando corresponda).
7. El rol de la familia: quien pone las reglas trata datos de otra persona. Hay que definir quién es
   responsable de qué, y cómo consiente la persona mayor que su familia vea sus compras.
8. Si guardar en una red pública un historial de pagos por familia, aunque sin nombres, es compatible
   con el derecho a eliminar datos. La cadena no se puede borrar.
9. Con dinero real: Ley 20.950 y la CMF (medios de pago con provisión de fondos). Ver
   `docs/modelo-de-negocio.md`.
10. Los términos de uso de las tiendas sobre el uso de sus precios. Ver `docs/fuentes-de-precios.md`.
