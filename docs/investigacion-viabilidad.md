# Investigación de viabilidad: precios, pago y financiamiento

Escrito el 2 de diciembre de 2026, cerca de las 18:00 (hora de Chile). Completa la sección 8 de
`docs/continuacion-revision.md`.

**Regla de este documento:** cada dato dice si está *verificado* (lo leí hoy en la fuente que se
cita) o *por verificar*. Las búsquedas se hicieron el 2 de diciembre de 2026. No soy abogado: esto
orienta al equipo, no reemplaza una asesoría legal.

## Resumen

1. **Leer precios públicos sin saltar bloqueos no es un delito.** La ley exige dos cosas a la vez:
   entrar sin permiso y superar una barrera técnica. *Verificado.*
2. **Los términos de las tiendas sí lo restringen.** Falabella permite robots en su `robots.txt`,
   pero sus términos dicen que sus «compilaciones de datos» son suyas y que no se pueden copiar ni
   explotar sin permiso escrito. El riesgo es contractual, no penal. *Verificado.*
3. **Para la demo:** una foto pequeña de precios (nombre, precio, enlace y hora), sin fotos ni
   descripciones, con enlace a la tienda. **Para un producto real:** programas de afiliados y
   acuerdos con las tiendas. Falabella tiene uno propio: «Creators F».
4. **Pago: la plataforma nunca cobra ni ve una tarjeta.** Guardar saldo propio exige una sociedad
   especial inscrita en la CMF. Las gift cards son el medio de pago favorito de los estafadores.
5. **Quién paga:** la comisión de afiliado alcanza para pocas conversaciones de voz. Hace falta un
   segundo pagador: instituciones (cajas de compensación, municipios) o fondos públicos.

---

## 1. ¿Es legal obtener precios de forma automática?

### Ley 21.459, de delitos informáticos (verificado)

El artículo 2 castiga el «acceso ilícito»: «El que, sin autorización o excediendo la autorización
que posea **y** superando barreras técnicas o medidas tecnológicas de seguridad, acceda a un
sistema informático». La pena es presidio menor en su grado mínimo o multa de 11 a 20 UTM.

Una sentencia de la Corte de Apelaciones de Chillán (rol 565-2026) dice que los dos requisitos
deben darse juntos. Consecuencia: leer una página pública no es acceso ilícito. **Saltar un bloqueo
sí puede serlo.** Ripley responde «403» desde Cloudflare a las visitas automáticas: eso es una
barrera técnica. No se debe intentar saltarla.

### Términos de uso de Falabella.com (verificado, leídos hoy)

- **Sección 2, «Autorización de uso»:** «Puedes usar gratuitamente nuestro software [...] con el
  fin de visitar, comparar y adquirir [...]. Lo que no puedes hacer [...] es intervenirlos,
  copiarlos ni distribuirlos».
- **Sección 22, «Propiedad intelectual»:** los contenidos del sitio, incluidas las «compilaciones de
  datos», son de Falabella.com SpA. «Ningún producto, imagen o sonido pueden ser reproducidos,
  duplicados, copiados, vendidos, revendidos, visitados o explotados para ningún fin, en todo o en
  parte, sin el consentimiento escrito previo de Falabella.com SpA».

Lectura: el `robots.txt` deja entrar a los robots, pero los términos reservan los datos. Un precio
suelto es un dato. Copiar el catálogo de forma masiva, o las fotos y los textos, choca con la
sección 22. Para la demo el riesgo es bajo si se cumplen las reglas del final de esta sección.

### Mercado Libre (verificado en parte)

- Su `robots.txt` prohíbe todo el sitio a los agentes de IA (ver la sección 6 del documento de
  traspaso).
- Sus avisos de privacidad de Argentina y Colombia dicen que toma medidas contra la «extracción
  automatizada de datos (scraping)». *Por verificar:* el texto equivalente de Chile.
- Tiene una API oficial con búsqueda de productos. Su documentación pide enviar un permiso de acceso
  (*access token*) en todas las llamadas. Hay que registrar una aplicación. **Este es el camino
  correcto para Mercado Libre.**

### Otras tiendas y leyes (por verificar)

- Términos de Paris, Ripley y Lider: no se revisaron. Por ahora vale lo que dice su `robots.txt`.
- Ley 17.336, de propiedad intelectual: protege las bases de datos cuando su selección o
  disposición es una creación. Los precios sueltos son hechos. *Por verificar* con el texto legal.
- **Ley 21.719, de datos personales:** se publicó el 13 de diciembre de 2024 y entra en vigencia el
  1 de diciembre de 2026. Pero el Senado aprobó el 28 de octubre de 2026 un proyecto para
  postergarla al 15 de octubre de 2027 (boletín 18.623-07). *Por verificar:* si ese proyecto ya se
  publicó. Mientras no se publique, la ley rige desde el 1 de diciembre. En el pitch conviene decir
  «diseñado según la Ley 21.719», no «ya obligatoria».
- Cómo obtiene Knasta sus datos: no es público. *Por verificar.*

### Reglas para el comparador

1. Solo tiendas cuyo `robots.txt` lo permite: hoy Falabella, Paris y Sodimac (páginas de producto).
2. Mercado Libre solo por su API oficial. Ripley, Lider y Hites quedan fuera.
3. Nunca saltar un bloqueo, un captcha ni un límite de visitas.
4. Pocas visitas, lentas, una vez. La demo usa una foto guardada y no lee sitios en vivo.
5. Guardar solo nombre, precio, enlace y hora de captura. No copiar fotos ni descripciones.
6. Mostrar siempre la tienda, el enlace y la hora. Decir «el más barato entre las tiendas
   revisadas», nunca «el más barato de Chile».
7. A futuro: afiliados y acuerdos con las tiendas, como fuente principal de datos.

---

## 2. Formas de pago

**Recomendación: la plataforma nunca cobra y nunca ve una tarjeta.** El asistente acompaña hasta la
caja de la tienda. La persona paga ahí, con el medio que ya usa. Antes, el asistente lee en voz alta
el resumen: producto, despacho y total.

| Opción | Qué encontré | Veredicto |
|---|---|---|
| Traspaso a la caja de la tienda | No toca dinero ni datos de pago. | **Recomendada.** |
| Saldo prepagado propio | La Ley 20.950 exige constituir una sociedad anónima especial de giro exclusivo e inscribirse en el registro de emisores de la CMF. Los fondos deben quedar en caja o en instrumentos autorizados por el Banco Central. *Verificado.* | No viable para el equipo. |
| Gift cards | La FTC de EE. UU. dice que «las tarjetas de regalo son para hacer regalos, no para realizar pagos». En 2021, el 27% de los mayores de 60 años que pagaron a un estafador lo hizo con una tarjeta de regalo o recargable (Comité de Envejecimiento del Senado de EE. UU.). *Verificado.* | No recomendada: enseña un hábito riesgoso. |
| Pago con agentes (AP2 de Google, ACP de OpenAI y Stripe, Visa Intelligent Commerce, Mastercard Agent Pay) | Son estándares nuevos de 2025. AP2 usa «mandatos» firmados que prueban qué aprobó la persona. ACP apunta a compras con la persona presente. *Verificado.* | Hoja de ruta, no para la demo. Sirve en el pitch: la industria también exige la aprobación humana. |
| Demo con Transbank | Transbank tiene un ambiente de integración (de prueba) en sus SDK oficiales. *Por verificar:* las tarjetas de prueba. | Opcional. Si no, un pago simulado y rotulado. |
| Fintoc o Khipu (de cuenta a cuenta) | No se investigó. *Por verificar.* | — |

Resguardo opcional para personas mayores: antes de pagar, la persona puede enviarle el resumen a
alguien de confianza. Fable ya construyó ese botón para WhatsApp.

---

## 3. Quién paga y si es rentable

### Tamaño del público (verificado)

- **3.665.028 personas de 60 años o más**, el 19,8% de la población (INE, Censo 2024). Serían el
  26,4% en 2035.
- **17,6% de los adultos tiene discapacidad**, unas 2.703.893 personas (ENDIDE 2022). La cifra no
  se puede sumar a la anterior: hay personas en ambos grupos.

### Ingresos posibles (verificado, con fuentes de prensa)

- **Falabella, «Creators F»:** comisión de 6% a 15% según la categoría. La venta cuenta si ocurre
  dentro de 48 horas desde el enlace. Hasta 30 enlaces activos.
- **Mercado Libre Afiliados:** hasta 8% por venta.
- **Paris (en Awin):** 2,2% por acción, con 30 días de atribución.
- **Knasta:** su modelo de ingresos no es público. *Por verificar.*

### Costos (verificado en la página de precios de ElevenLabs, el 2 de diciembre)

- **Agente de voz de ElevenLabs:** US$0,08 por minuto, más el costo del modelo de lenguaje, que se
  cobra aparte.
- **Audios fijos (texto a voz):** 1 crédito por carácter. Los 46 audios de la app usan 4.766.
- **Firecrawl:** 1 crédito por página leída, 2 por cada 10 resultados de búsqueda. El plan gratis
  trae 1.000 al mes.

### Cuenta rápida (estimación mía)

Un tostador de $20.000 con 6% de comisión deja $1.200. Una conversación de voz de 5 minutos cuesta
US$0,40 más el modelo de lenguaje. Con un dólar cerca de $900 a $1.000 (*por verificar*), **una
venta paga unas 3 conversaciones.** Si menos de 1 de cada 3 conversaciones termina en compra, el
modelo pierde plata.

**Conclusión:** la comisión sola no basta. Modelo mixto sugerido:

1. **Un pagador institucional:** cajas de compensación, municipios o programas para personas
   mayores, que pagan por persona acompañada.
2. **Comisión de afiliado**, como ingreso extra.
3. **Costos bajos:** precios guardados en vez de lecturas en vivo. Voz del navegador o audios ya
   generados para los textos fijos. El agente conversacional solo cuando la persona lo pide.
4. **Fondos públicos para partir:** FONAPI de SENADIS (hasta $10 millones por proyecto; la
   convocatoria 2026 cerró el 23 de marzo) y Semilla Inicia de CORFO (hasta $17 millones; la
   convocatoria 2026 cerró el 15 de junio). Ambos sirven para 2027.

---

## 4. Lo que sigue sin confirmar

- Términos de uso de Paris, Ripley, Lider y Mercado Libre Chile.
- Si se publicó la postergación de la Ley 21.719.
- El texto de la Ley 17.336 sobre bases de datos.
- Las tarjetas de prueba de Transbank.
- Fintoc y Khipu.
- Cómo gana dinero Knasta y de dónde saca sus datos.
- El tipo de cambio del dólar.

## Fuentes

- Ley 21.459, texto oficial: <https://www.bcn.cl/leychile/navegar?idNorma=1177743> y Diario Oficial:
  <https://www.diariooficial.interior.gob.cl/publicaciones/2022/06/20/43283/01/2145558.pdf>
- Sentencia CA Chillán 565-2026 (acceso indebido, requisitos del tipo):
  <https://enestrado.com/wp-content/uploads/2026/09/CA-Chillan-565-2026-Acoge-Nulidad.-Acceso-indebido.-Req.-tipo_-Ma-Daniela-Carrasco-Absuelve.pdf>
- Términos de Falabella.com: <https://www.falabella.com/falabella-cl/page/terminos-condiciones-uso-falabellacom>
- Ley 21.719 y su postergación: <https://www.bcn.cl/balance-legislativo/detalle/ficha_LEY_21719_2024-12-13>,
  <https://www.garrigues.com/es_ES/noticia/chile-redefine-marco-privacidad-ciberseguridad-nuevas-reglas-cumplimiento-cambios.md>,
  <https://www.camara.cl/cms/?p=100841>
- Mercado Libre, privacidad (scraping): <https://www.mercadolibre.com.ar/privacidad/declaracion-privacidad/31256>;
  API de ítems y búsquedas: <https://developers.mercadolibre.cl/en_us/items-and-searches>;
  uso del permiso de acceso: <https://developers.mercadolibre.com.ar/recomendaciones-de-autorizacion-y-token>
- Ley 20.950 y registro CMF: <https://www.bcn.cl/leychile/navegar?idLey=20950>,
  <https://www.cmfchile.cl/portal/principal/623/w4-article-69081.html>,
  <https://coleccion.bcentral.cl/documents/33528/115568/CapIIIJ13.pdf>
- Gift cards: <https://www.aarp.org/espanol/dinero/estafas-y-fraudes/tarjetas-regalo.html>,
  <https://www.aging.senate.gov/download/aging-committee-spanish-fraud-book-2022?download=1>
- Pagos con agentes: <https://cloud.google.com/blog/products/ai-machine-learning/announcing-agents-to-payments-ap2-protocol/?hl=en>,
  <https://www.digitalcommerce360.com/2025/10/16/visa-mastercard-both-launch-agentic-ai-payments-tools/>,
  <https://fidoalliance.org/building-the-trust-layer-for-agentic-payments-with-ap2-and-verifiable-intent/>
- Transbank, ambiente de integración: <https://www.transbankdevelopers.cl/public/files/Upgrade_API_1.2_V2.pdf>
- Censo 2024, personas mayores: <https://www.ine.gob.cl/sala-de-prensa/prensa/general/noticia/2026/09/29/en-el-pa%C3%ADs-residen-3.665.028-personas-de-60-a%C3%B1os-o-m%C3%A1s-equivalentes-al-19-8-de-la-poblaci%C3%B3n-residente>
- ENDIDE 2022: <https://observatorio.ministeriodesarrollosocial.gob.cl/storage/docs/endide/230128_Presentacion_resultados_ENDIDE_2022(Poblacion-adulta).pdf>
- Afiliados: Falabella Creators F <https://chocale.cl/2025/08/puedes-ganar-plata-recomendando-productos-falabella-se-suma-a-mercado-libre-y-lanza-su-propio-programa-de-afiliados/>,
  <https://www.falabella.com/falabella-cl/page/creators>; Mercado Libre <https://www.mercadolibre.cl/l/afiliados>;
  Paris en Awin <https://ui.awin.com/merchant-profile/124148>
- Knasta: <https://www.bluradio.com/tecnologia/knasta-la-plataforma-que-compara-y-verifica-las-ofertas-publicadas-en-paginas-webs>
- Precios de agentes de ElevenLabs: <https://elevenlabs.io/pricing/agents>
- Firecrawl, créditos: <https://docs.firecrawl.dev/billing>
- FONAPI: <https://www.chileatiende.gob.cl/fichas/35408>; Semilla Inicia: <https://www.chileatiende.gob.cl/fichas/67002-semilla-inicia>
