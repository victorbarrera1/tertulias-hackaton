# Protección de datos personales en el comparador con voz

Escrito el 2 de diciembre de 2026. Base legal: Ley 21.719, que reemplaza a la Ley 19.628. Texto
leído hoy en la Biblioteca del Congreso: <https://www.bcn.cl/leychile/navegar?idNorma=1209272>.

**Por qué importa:** el jurado evalúa la viabilidad (20%) con «prototipo realista, recursos, costos
y **cuidado de los datos**». Además, los usuarios son personas mayores: hay que cuidarlos más, no
menos.

**Vigencia (corregido el 3 de diciembre):** la Ley 21.855, publicada el 23 de noviembre de 2026,
postergó la entrada en vigencia de la Ley 21.719 al 15 de octubre de 2027. Hoy rige la Ley 19.628.
El comparador se diseña como si la ley nueva ya rigiera. No soy abogado: esto orienta al equipo.

## 1. Lo que dice la ley (verificado en el texto oficial)

| Artículo | Qué dice | Qué significa para nosotros |
|---|---|---|
| 2, letra g | Los datos biométricos son **datos sensibles**. | Máximo cuidado. |
| 16 ter | Los datos biométricos son los que «permitan o confirmen la identificación única» de una persona, «tales como [...] **la voz**». | La voz se usa solo para entender lo que la persona pide. **Nunca para identificarla.** No se guarda. |
| 12 | El consentimiento debe ser «libre, informado y específico», «previo» e «inequívoco», con una declaración o un acto afirmativo. | Antes de abrir el micrófono, una pantalla explica y la persona toca «Sí, usar el micrófono». |
| 14 ter | El responsable debe publicar: su política de datos con fecha y versión; quién es y cómo contactarlo; qué datos trata, para qué, con qué base y a quién los entrega; sus medidas de seguridad; los derechos de acceso, rectificación, supresión, oposición y portabilidad; el derecho a reclamar ante la Agencia; y las transferencias a otros países. | Una página «Privacidad» con esos puntos, en lenguaje simple (ver la sección 4). |
| 14 quáter | Protección de datos **desde el diseño y por defecto**. | No pedir datos que no se necesitan. Todo apagado hasta que la persona lo active. |
| 15 ter | Evaluación de impacto obligatoria si hay alto riesgo: perfiles automáticos con efectos jurídicos, tratamiento masivo, monitoreo de zonas públicas, o datos sensibles sin consentimiento. | El prototipo no cae en esos casos. Igual conviene una evaluación de una página (sección 6). |
| 27 | Transferir datos a otro país es lícito si ese país tiene protección adecuada, o si hay cláusulas contractuales o una certificación con garantías adecuadas. | ElevenLabs y Vercel están en EE. UU. Hay que declararlo y apoyarse en sus contratos de tratamiento de datos. |

## 2. Qué datos trata el comparador

| Dato | ¿Se trata? | Cómo se cuida |
|---|---|---|
| Nombre, RUT, correo, teléfono, dirección | **No. Nunca se piden.** | No hay cuentas ni registro. Si la persona dice uno de estos datos, el asistente responde «no necesito ese dato» y no lo repite. |
| Tarjeta o datos de pago | **No. Nunca.** | La plataforma no cobra. La persona paga en la tienda. |
| Voz | Solo si la persona activa el micrófono. | Se usa para entender, no para identificar. En el agente de ElevenLabs: `record_voice: false`, `delete_audio: true`. |
| Transcripción de la conversación | Sí, mientras dura la conversación. | Se muestra en pantalla. En ElevenLabs se guarda 1 día (`retention_days: 1`, ya configurado). El borrado automático de datos personales no está disponible en el plan Creator; por eso el agente no pide datos y responde «No necesito ese dato» si la persona los dice. |
| Lo que la persona busca | Sí, para responder. | No se guarda en ningún servidor propio. |
| Preferencias (voz automática, tamaño de letra) | Sí. | Solo en el navegador (`localStorage`). Botón «Borrar mis datos». |
| Dirección IP | La registra el hosting. | Vercel guarda registros técnicos. Se declara en la página de privacidad. |
| Precios de tiendas | Sí. | Solo datos de productos. **No copiar reseñas**: traen nombres de personas. |

## 3. Aviso antes de hablar con la agente (como quedó el 3 de diciembre)

La portada sigue la pantalla para personas mayores de «Remedio Seguro»: un círculo grande con el
micrófono y la frase «Toque para hablar». No hay un aviso intermedio. Víctor lo pidió así, porque
un aviso con varios pasos o con desplazamiento hace que la persona se pierda.

El consentimiento se resuelve en la misma pantalla:

1. **La información está escrita junto al micrófono, antes de tocar:** «Su voz no se graba. Nuestra agente la transcribe para poder ayudarle.»
   Víctor pidió quitar de esa línea la mención a ElevenLabs y a Estados Unidos. Ese dato sigue en
   «Privacidad», en la pantalla «A quién llega», a un toque desde la portada.
2. **El toque en el micrófono es el acto afirmativo.** Antes de ese toque no se carga la agente ni
   se contacta al proveedor. Una prueba automática lo comprueba.
3. **El navegador pide su propio permiso** para el micrófono. Mientras lo pide, la página dice
   «Permita el micrófono». Si la persona dice que no, la página abre el buscador escrito.

Escribirle a la agente es otra opción: está bajo el buscador, con su propio aviso de que el mensaje
viaja a ElevenLabs y se guarda un día.

**Punto débil, para decidir con calma después de la hackatón:** el aviso junto al micrófono es
corto. Para un producto real conviene que una persona con formación legal revise si basta.

## 4. Página «Privacidad» (artículo 14 ter)

Debe tener, en lenguaje simple:

1. Fecha y versión de la política.
2. Quién es el responsable: el equipo «hola mundo» de la Hackathon Tertulias 2026. Correo de
   contacto: **victor.barrera@mail.udp.cl**.
3. Qué datos se tratan, de quién y para qué: la tabla de la sección 2, resumida.
4. La base legal: el consentimiento de la persona.
5. A quién se entregan: ElevenLabs (voz y conversación), Google (el modelo de lenguaje Gemini
   3.5 Flash, que ElevenLabs usa para responder) y Vercel (hosting). Todos en EE. UU.
6. Las medidas de seguridad: sin cuentas, sin guardar voz, claves solo en el servidor, conexión
   cifrada.
7. Los derechos: acceso, rectificación, supresión, oposición y portabilidad. Cómo pedirlos:
   escribir a victor.barrera@mail.udp.cl.
8. El derecho a reclamar ante la Agencia de Protección de Datos Personales.
9. Las transferencias a EE. UU. y la garantía usada: los contratos de tratamiento de datos de cada
   proveedor. *Por verificar* que ElevenLabs y Vercel ofrezcan ese contrato.

## 5. Reglas para el código

1. El micrófono parte apagado. Se enciende solo con el consentimiento de la sección 3.
2. El estado del micrófono se ve siempre, con texto.
3. Nada de cuentas, formularios de datos personales, cookies de seguimiento ni analítica de terceros.
4. Las claves de ElevenLabs y Firecrawl viven solo en el servidor (variables de Vercel o `.env`).
5. El prompt del agente prohíbe pedir datos personales o de pago.
6. La transcripción se muestra en pantalla y se borra al cerrar la página.
7. Botón «Borrar mis datos», que limpia el `localStorage`.

## 6. Evaluación de impacto (versión de una página)

- **Qué se trata:** voz y texto de lo que la persona busca, durante la conversación.
- **Riesgo principal:** la voz puede identificar a una persona (dato biométrico) y los usuarios son
  personas mayores.
- **Medidas:** no grabar, no identificar, retención mínima, consentimiento previo, alternativa por
  texto, no pedir datos personales ni de pago.
- **Riesgo que queda:** el proveedor procesa la voz en EE. UU. durante la conversación. Se informa y
  la persona puede elegir escribir.

## 7. Para el one pager y el pitch

«**Privacidad desde el diseño:** no pedimos ningún dato personal. Su voz no se graba. Todo se puede
hacer escribiendo. Diseñado según la nueva Ley 21.719 de protección de datos.»
