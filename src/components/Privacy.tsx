import { useState, type ReactNode } from 'react';
import { APP_NAME } from '../data/index.ts';
import { ViewTitle } from './ViewTitle.tsx';

/** Fecha y versión de esta política. Cámbielas cada vez que cambie el texto. */
export const POLICY_VERSION = '1.2';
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
 * «Privacidad», en páginas cortas: una idea por pantalla, sin deslizar.
 * Sigue los puntos del artículo 14 ter de la Ley 21.719, en lenguaje simple. No es una certificación.
 */
const PAGES: Page[] = [
  {
    title: 'No pedimos sus datos',
    body: (
      <>
        <p className="lead">Nunca pedimos su nombre, RUT, correo, teléfono ni dirección.</p>
        <p>Tampoco su tarjeta: esta página no cobra. Usted paga en la tienda.</p>
      </>
    ),
  },
  {
    title: 'Su voz',
    body: (
      <>
        <p className="lead">Se usa solo para entenderle. No se graba y no sirve para saber quién es usted.</p>
        <p>Buscar escribiendo no envía nada. Lo que le dice a Javiera se guarda 1 día como texto.</p>
      </>
    ),
  },
  {
    title: 'A quién llega',
    body: (
      <>
        <p className="lead">Solo si usa a Javiera: a ElevenLabs y a Google. Vercel aloja la página.</p>
        <p>Están en Estados Unidos. Los datos viajan cifrados y bajo sus contratos de datos.</p>
      </>
    ),
  },
  {
    title: 'Su permiso',
    body: (
      <>
        <p className="lead">El micrófono parte apagado. Se enciende solo cuando usted lo toca.</p>
        <p>Javiera es inteligencia artificial. Ella sugiere: usted decide y usted paga.</p>
      </>
    ),
  },
  {
    title: 'Sus derechos',
    body: (
      <>
        <p className="lead">Puede pedir ver, corregir, borrar o llevarse sus datos, y oponerse a su uso.</p>
        <p>
          Escriba al equipo «hola mundo», de {APP_NAME}: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. También
          puede reclamar ante la Agencia de Protección de Datos.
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
          <ViewTitle key="borrar" docTitle="Privacidad: borrar mis datos" className="q">
            Borrar mis datos
          </ViewTitle>
          <p className="lead">Este aparato guarda dónde va su compra y, si su familia lo creó, el permiso de compras y los pedidos.</p>
          <p className="elder-hint optional">
            Versión {POLICY_VERSION}, del {POLICY_DATE}. Diseñado según la Ley 21.719.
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
            Borrar mis datos de este aparato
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
