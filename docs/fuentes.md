# Fuentes de los momentos

Cada momento de Tienda Escuela se basa en una alerta o recomendación de una institución de Chile.
Esta tabla dice qué fuente usa cada momento y qué dice esa fuente.

**Cómo usar esta tabla.** Una persona del equipo abre el enlace, lee la fuente y comprueba que dice
lo que aparece en la columna «Qué dice la fuente». Después escribe su nombre en «Verificado por» y
cambia `"verified": false` por `"verified": true` en `src/data/moments.json`. Hasta entonces, la app
muestra junto a la fuente el aviso «Una persona del equipo aún debe revisar esta fuente».

**Estado al 2 de diciembre de 2026.** Los 9 momentos tienen fuente. Ninguno está verificado por una
persona.

## Momentos

| Momento | Fase | Qué es | Fuente | URL | Qué dice la fuente | Verificado por |
|---|---|---|---|---|---|---|
| `pre-oferta-copia` | Entrada | Trampa. Oferta demasiado buena que lleva a una tienda copia. | SERNAC, «No todo lo que brilla es Cyber» (30 de mayo de 2025) | https://www.sernac.cl/portal/604/w3-article-86081.html | Describe los «sitios web clonados»: páginas falsas que imitan a tiendas reales usando dominios parecidos. Dice que los delincuentes se aprovechan de la urgencia para conseguir una oferta, y que las ofertas falsas anuncian productos muy baratos que no existen o nunca se entregan. Recomienda verificar el sitio web donde se compra. | |
| `pre-confirmacion` | Entrada | Aviso real. Confirmación del pedido con número y sin enlace de pago. | Correos de Chile, página «Estafas» | https://www.correos.cl/estafas | Dice que hay que desconfiar de cualquier SMS o correo que pida entrar a un enlace para hacer una gestión, y que los pagos se hacen solo dentro del sitio oficial. El aviso de este momento se escribió sin esas señales: no trae enlace de pago y no pide datos. La fuente no describe este aviso: describe las señales de fraude que el aviso no tiene. | |
| `prac-premio` | Práctica | Trampa. «Ganó una gift card, ingrese sus datos». | Correos de Chile, página «Estafas» | https://www.correos.cl/estafas | Dice que el phishing busca conseguir datos personales y de tarjetas bancarias a través de falsos concursos y premios. Da como señal de fraude un concurso que pide datos personales, entrar a un enlace o entregar datos de cuentas bancarias. | |
| `prac-descuento-real` | Práctica | Aviso real. Descuento dentro de la misma tienda. | Gobierno de Chile, campaña «No hagas click» de la Subsecretaría del Interior y SERNAC (noviembre de 2020) | https://www.gob.cl/noticias/no-hagas-click-sernac-lanzo-plan-para-realizar-compras-por-internet-de-forma-segura/ | Recomienda chequear que un sitio sea el oficial de una empresa antes de entregar cualquier dato, y pagar por canales formales o directamente desde el sitio comercial de la tienda. El aviso de este momento cumple esas recomendaciones: todo ocurre en la misma tienda y no pide datos. La fuente no describe este aviso. | |
| `prac-transferencia` | Práctica | Trampa. Pago por transferencia fuera del sitio a cambio de un descuento. | SERNAC, «No todo lo que brilla es Cyber» (30 de mayo de 2025) | https://www.sernac.cl/portal/604/w3-article-86081.html | Dice que los estafadores desvían al comprador a WhatsApp o mensajes privados, donde piden pagos por transferencia sin ninguna protección. Recomienda no hacer transferencias directas a cuentas personales, porque no cuentan con mecanismos de devolución en caso de estafa. | |
| `prac-chat-clave` | Práctica | Trampa. Falso servicio al cliente que pide la clave y el código del SMS. | ChileAtiende e Instituto de Previsión Social, campaña «Más vale prevenir» (actualizada el 29 de abril de 2026) | https://www.chileatiende.gob.cl/fichas/81544-campana-mas-vale-prevenir | Dice que no hay que entregar códigos de verificación, y que hay que desconfiar si piden actualizar una contraseña, entrar a un vínculo o digitar la clave. Ante un supuesto bloqueo de la cuenta, recomienda contactar directamente a la institución. La fuente habla de falsos funcionarios y falsos bancos, no de chats de tiendas. | |
| `prac-arancel` | Práctica | Trampa. Correo «su pedido está retenido, pague el arancel aquí». | Correos de Chile, página «Estafas» | https://www.correos.cl/estafas | Da como señales de fraude un correo o SMS con solicitudes de datos personales y cobros de envíos con enlace de pago, y un SMS o WhatsApp con enlace de cobro de impuestos internacionales. Recomienda no pulsar la dirección que llega por SMS o correo y escribir la dirección oficial en el navegador. | |
| `post-oferta-copia` | Salida | Trampa. Oferta demasiado buena que lleva a una tienda copia. | Agencia Nacional de Ciberseguridad (ANCI), «Ciberconsejos para compras on line seguras» (2 de noviembre de 2020) | https://anci.gob.cl/noticias/ciberconsejos-para-compras-on-line-seguras/ | Presenta un buscador de sitios web oficiales de compra, para identificar si una página es potencialmente falsa. Dice que la conducta más alertada son las estafas al comprar en tiendas y páginas web fraudulentas. | |
| `post-confirmacion` | Salida | Aviso real. Confirmación del pedido con número y sin enlace de pago. | ChileAtiende e Instituto de Previsión Social, campaña «Más vale prevenir» (actualizada el 29 de abril de 2026) | https://www.chileatiende.gob.cl/fichas/81544-campana-mas-vale-prevenir | Dice que ante un correo sospechoso no hay que abrir enlaces ni vínculos que pidan claves o información personal. El aviso de este momento se escribió sin esas señales. La fuente no describe este aviso. | |

## Lo que una persona debe revisar con cuidado

1. **Los dos avisos reales de confirmación y el descuento real.** Las fuentes no describen avisos
   legítimos. Describen las señales de fraude. Los tres avisos reales se escribieron sin esas
   señales. Esa lectura es del equipo, no de la fuente.
2. **El chat que pide la clave.** La fuente habla de falsos funcionarios y bancos. El momento lo
   lleva a un falso servicio al cliente de una tienda.
3. **Las cifras del one-pager.** Ver `docs/one-pager.md`. Hay una cifra marcada `[PENDIENTE]`.

## Cifras

| Cifra | Fuente | URL | Estado | Verificado por |
|---|---|---|---|---|
| En 2020, los reclamos por fraudes en comercio electrónico ante el SERNAC subieron 246%: de 355 a 1.230 casos, entre enero y la fecha de la nota, comparado con el mismo período de 2019. | Gobierno de Chile, campaña «No hagas click» (noviembre de 2020) | https://www.gob.cl/noticias/no-hagas-click-sernac-lanzo-plan-para-realizar-compras-por-internet-de-forma-segura/ | Leída completa. Es de 2020. | |
| En 2015, un 66% de los adultos mayores declaró nunca haberse conectado a internet (Sexta Encuesta Nacional de Acceso y Uso de Internet, SUBTEL). | SENAMA (16 de octubre de 2015) | https://www.senama.gob.cl/noticias/entregan-resultados-del-estudio-sobre-acceso-y-uso-de-internet-en-las-personas-mayores | Leída completa. Es de 2015: sirve como referencia histórica. | |
| Solo un 7,5% de las personas mayores de 60 años en Chile hace un uso intensivo de internet. | SENAMA, «Estrategia Nacional de Inclusión Digital Personas Mayores 2025-2035» (PDF) | https://www.senama.gob.cl/storage/docs/ESTRATEGIA_NACIONAL_DE_INCLUSIO%CC%81N_DIGITAL_A_PERSONAS_MAYORES_2025-2035_-_revision_SEGEGOB_-_vf_2.pdf | `[PENDIENTE]` Solo se vio el extracto de la búsqueda. El PDF no se pudo abrir. Falta confirmar la cifra, su año y su fuente. | |

## Cómo se obtuvieron las fuentes

- Las búsquedas se hicieron con Firecrawl el 2 de diciembre de 2026.
- El script `scripts/research.mjs` está listo, pero **no se ejecutó**: no había `FIRECRAWL_API_KEY`
  en `.env`. Las búsquedas se hicieron con el conector de Firecrawl de Claude Code, con las mismas
  consultas del script.
- `research/sources.json` tiene 15 fuentes oficiales. El campo `readInFull` dice si la página se
  leyó completa (6 fuentes) o si solo se vio el extracto de la búsqueda (9 fuentes).
- Los 9 momentos usan solo fuentes leídas completas.
- No se encontró una alerta oficial dedicada solo a premios o gift cards falsas. El momento
  `prac-premio` usa la página de Correos de Chile, que sí nombra los falsos concursos y premios.
