import { useState, type ReactNode } from 'react';
import { APP_NAME } from '../data/index.ts';
import { ViewTitle } from './ViewTitle.tsx';

/** Fecha y versión de esta política. Cámbielas cada vez que cambie el texto. */
export const POLICY_VERSION = '2.0';
export const POLICY_DATE = '3 de diciembre de 2026';
/** Correo de contacto del responsable. */
export const CONTACT_EMAIL = 'victor.barrera@mail.udp.cl';

interface PrivacyProps {
  /** Borra lo guardado en este aparato. */
  onClear: () => void;
  onBack: () => void;
}

interface Page {
  title: string;
  body: ReactNode;
}

/**
 * «Privacidad», en páginas cortas: una idea por pantalla, sin deslizar. Dice tres cosas por
 * separado: qué queda en este aparato, qué reciben los proveedores de voz y qué queda público.
 * Hoy rige la Ley 19.628; la Ley 21.719 rige desde el 15 de octubre de 2027 (Ley 21.855). No es
 * una certificación: ver docs/proteccion-de-datos.md.
 */
const PAGES: Page[] = [
  {
    title: 'No pedimos sus datos',
    body: (
      <>
        <p className="lead">Nunca pedimos su nombre, RUT, correo, teléfono, dirección ni tarjeta.</p>
        <p>Las compras son de prueba: no se cobra dinero real. La familia de ejemplo usa nombres inventados.</p>
      </>
    ),
  },
  {
    title: 'En este aparato',
    body: (
      <>
        <p className="lead">Aquí quedan las reglas de la familia de ejemplo, las operaciones de prueba y la hoja del equipo.</p>
        <p>No salen de este navegador. Buscar escribiendo tampoco envía nada a nadie.</p>
      </>
    ),
  },
  {
    title: 'Su voz',
    body: (
      <>
        <p className="lead">Solo si usted acepta, su voz viaja a ElevenLabs, en Estados Unidos, para entenderle y responderle.</p>
        <p>El audio no se graba. La conversación escrita se guarda 1 día. Si dice un dato personal, ElevenLabs lo recibe igual: mejor no lo diga.</p>
      </>
    ),
  },
  {
    title: 'A quién llega',
    body: (
      <>
        <p className="lead">Si usa a Javiera: ElevenLabs recibe lo que usted dice o escribe, y Google escribe las respuestas.</p>
        <p>También reciben qué producto mira y el total, sin nombres. Vercel aloja la página. Los tres están en Estados Unidos.</p>
      </>
    ),
  },
  {
    title: 'Lo que queda público',
    body: (
      <>
        <p className="lead">Hoy, nada: las operaciones son una simulación en este aparato.</p>
        <p>Si el equipo enciende el pago de prueba, quedan en una red pública de prueba el monto, la tienda y un código del producto. Sin nombres. Lo público no se puede borrar.</p>
      </>
    ),
  },
  {
    title: 'Sus derechos',
    body: (
      <>
        <p className="lead">Puede dejar de usar a Javiera cuando quiera y pedir ver, corregir o borrar sus datos.</p>
        <p>
          Lo de este aparato lo borra usted, en la página siguiente. Por lo que tengan los proveedores, escriba al equipo «hola mundo», de{' '}
          {APP_NAME}: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </>
    ),
  },
];

export function Privacy({ onClear, onBack }: PrivacyProps) {
  const [page, setPage] = useState(0);
  const [cleared, setCleared] = useState(false);
  const last = page === PAGES.length;

  if (last) {
    return (
      <>
        <div className="screen-body">
          <ViewTitle key="borrar" docTitle="Privacidad: borrar los datos de este aparato" className="q">
            Borrar los datos de este aparato
          </ViewTitle>
          <p className="lead">Se borran las reglas y las operaciones de la familia de ejemplo, la hoja de prueba y su aceptación del aviso de Javiera.</p>
          <p className="elder-hint">No borra lo que ya recibió ElevenLabs: eso se borra solo, en 1 día.</p>
          <p className="elder-hint optional">
            Versión {POLICY_VERSION}, del {POLICY_DATE}. Rige la Ley 19.628. La Ley 21.719 rige desde el 15 de octubre de 2027.
          </p>
          <p aria-live="polite" className="cleared">
            {cleared ? '✓ Listo. Se borró lo guardado en este aparato.' : ''}
          </p>
        </div>
        <div className="screen-actions">
          <button
            type="button"
            className="yes"
            onClick={() => {
              onClear();
              setCleared(true);
            }}
          >
            Borrar los datos de este aparato
          </button>
          <button type="button" className="no" onClick={onBack}>
            Volver al inicio
          </button>
        </div>
      </>
    );
  }

  const current = PAGES[page];
  return (
    <>
      <div className="screen-body">
        <ViewTitle key={page} docTitle={`Privacidad ${page + 1}`} className="q">
          {current.title}
        </ViewTitle>
        {current.body}
      </div>
      <div className="screen-actions">
        <button type="button" className="yes" onClick={() => setPage(page + 1)}>
          Siguiente
          <span className="yes__small">
            {page + 1} de {PAGES.length + 1}
          </span>
        </button>
        <div className="quiet-row">
          {page > 0 && (
            <button type="button" className="link-quiet" onClick={() => setPage(page - 1)}>
              Anterior
            </button>
          )}
          <button type="button" className="link-quiet" onClick={onBack}>
            Volver al inicio
          </button>
        </div>
      </div>
    </>
  );
}
