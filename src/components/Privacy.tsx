import { useState } from 'react';
import { APP_NAME, storeNames, uiTexts } from '../data/index.ts';
import { ViewTitle } from './ViewTitle.tsx';

/** Fecha y versión de esta política. Cámbielas cada vez que cambie el texto. */
export const POLICY_VERSION = '1.1';
export const POLICY_DATE = '2 de diciembre de 2026';
/** Correo de contacto del responsable. */
export const CONTACT_EMAIL = 'victor.barrera@mail.udp.cl';

interface PrivacyProps {
  /** Borra lo guardado en este aparato. */
  onClear: () => void;
  onBack: () => void;
}

/**
 * Página «Privacidad». Sigue los puntos del artículo 14 ter de la Ley 21.719,
 * en lenguaje simple. Diseñada según esa ley: no es una certificación.
 */
export function Privacy({ onClear, onBack }: PrivacyProps) {
  const [cleared, setCleared] = useState(false);

  return (
    <>
      <ViewTitle docTitle="Privacidad">Privacidad</ViewTitle>
      <p className="lead">
        No le pedimos ningún dato personal. Su voz no se graba. Todo se puede hacer escribiendo.
      </p>
      <p className="soft">
        Versión {POLICY_VERSION}, del {POLICY_DATE}. Hoy rige en Chile la Ley 19.628. Esta página ya se diseñó según
        la Ley 21.719, que la reemplaza desde el 15 de octubre de 2027.
      </p>

      <section aria-labelledby="p-quien" className="section">
        <h2 id="p-quien">Quién responde por sus datos</h2>
        <p>
          El equipo «hola mundo», de la Hackathon Tertulias 2026. {APP_NAME} es un prototipo hecho por estudiantes.
        </p>
        <p>
          Para cualquier consulta, escriba a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>

      <section aria-labelledby="p-nunca" className="section">
        <h2 id="p-nunca">Lo que nunca le pedimos</h2>
        <ul>
          <li>Su nombre, su RUT, su correo, su teléfono o su dirección.</li>
          <li>Datos de su tarjeta o de su banco. Esta página no cobra: usted paga en la tienda.</li>
          <li>Una cuenta o una clave. Aquí no hay registro.</li>
        </ul>
        <p>Si usted le dice uno de esos datos a la asistente, ella responde «No necesito ese dato» y no lo repite.</p>
      </section>

      <section aria-labelledby="p-que" className="section">
        <h2 id="p-que">Qué datos se usan y para qué</h2>
        <ul>
          <li>
            <strong>Lo que usted busca escribiendo.</strong> La búsqueda se hace en su aparato. No se envía a ningún
            servicio.
          </li>
          <li>
            <strong>Lo que le escribe a Javiera,</strong> si elige escribirle. Viaja al proveedor de la asistente, igual
            que la voz.
          </li>
          <li>
            <strong>Su voz,</strong> solo si usted enciende el micrófono. Se usa para entender lo que pide. No se graba,
            no se guarda y no se usa para saber quién es usted.
          </li>
          <li>
            <strong>El texto de la conversación con la asistente.</strong> Se muestra en su pantalla y se borra de esta
            página al cerrarla. El proveedor de la voz lo guarda 1 día y después lo borra.
          </li>
          <li>
            <strong>Sus preferencias</strong> (por ejemplo, la lectura en voz alta). Quedan solo en este aparato.
          </li>
          <li>
            <strong>Datos técnicos de la conexión,</strong> como la dirección IP. Los registra el servicio que aloja la
            página.
          </li>
        </ul>
        <p>
          Los precios vienen de las páginas públicas de {storeNames()}. De ellas guardamos solo el nombre del producto,
          el precio, el enlace y la hora. No copiamos opiniones de clientes.
        </p>
      </section>

      <section aria-labelledby="p-base" className="section">
        <h2 id="p-base">Con qué permiso</h2>
        <p>
          Con su consentimiento. El micrófono parte apagado. Antes de encenderlo o de escribirle a Javiera, la página
          le explica qué pasa y usted decide. Puede decir que no y buscar sin Javiera.
        </p>
      </section>

      <section aria-labelledby="p-quienes" className="section">
        <h2 id="p-quienes">A quién llegan los datos</h2>
        <ul>
          <li>
            <strong>ElevenLabs</strong> (Estados Unidos): recibe su voz y la conversación, solo mientras usted habla con
            la asistente.
          </li>
          <li>
            <strong>Google</strong> (Estados Unidos): su programa Gemini escribe las respuestas de la asistente. Recibe
            el texto de la conversación.
          </li>
          <li>
            <strong>Vercel</strong> (Estados Unidos): aloja esta página y guarda registros técnicos.
          </li>
        </ul>
        <p>
          Estas empresas están fuera de Chile. Los datos viajan bajo los contratos de tratamiento de datos de cada
          una. Si usted no le habla ni le escribe a Javiera, ni ElevenLabs ni Google reciben nada.
        </p>
      </section>

      <section aria-labelledby="p-seguridad" className="section">
        <h2 id="p-seguridad">Cómo cuidamos los datos</h2>
        <ul>
          <li>No hay cuentas ni formularios con datos personales.</li>
          <li>La voz no se graba.</li>
          <li>Las claves de los servicios están solo en el servidor, nunca en esta página.</li>
          <li>La conexión va cifrada (https).</li>
          <li>No usamos publicidad ni programas de seguimiento.</li>
        </ul>
      </section>

      <section aria-labelledby="p-derechos" className="section">
        <h2 id="p-derechos">Sus derechos</h2>
        <p>
          Usted puede pedir ver sus datos, corregirlos, borrarlos, oponerse a su uso o llevárselos. Para hacerlo,
          escriba a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
        <p>También puede reclamar ante la Agencia de Protección de Datos Personales.</p>
      </section>

      <section aria-labelledby="p-ia" className="section">
        <h2 id="p-ia">Uso de inteligencia artificial</h2>
        <p>{uiTexts.ai}</p>
        <p>La asistente sugiere. Usted decide y usted paga, en la tienda.</p>
      </section>

      <section aria-labelledby="p-borrar" className="section card">
        <h2 id="p-borrar">Borrar mis datos</h2>
        <p>Borra lo que esta página guardó en este aparato: sus preferencias y la hoja de prueba.</p>
        <button
          type="button"
          className="btn btn--wide"
          onClick={() => {
            onClear();
            setCleared(true);
          }}
        >
          Borrar mis datos de este aparato
        </button>
        <p aria-live="polite" className="cleared">
          {cleared ? '✓ Listo. Se borró lo guardado en este aparato.' : ''}
        </p>
      </section>

      <button type="button" className="btn btn--secondary btn--wide" onClick={onBack} data-focus-fallback>
        Volver al inicio
      </button>
    </>
  );
}
