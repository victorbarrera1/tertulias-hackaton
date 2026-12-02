import { trustLink } from '../lib/trust.ts';
import type { Moment } from '../types.ts';

/**
 * «Preguntarle a alguien de confianza». Abre WhatsApp con un mensaje ya escrito.
 * La persona elige el contacto allá. La app no guarda ni envía nada.
 */
export function TrustButton({ moment }: { moment: Moment }) {
  return (
    <div className="trust">
      <a className="btn btn--secondary btn--wide" href={trustLink(moment)} target="_blank" rel="noopener noreferrer">
        <span aria-hidden="true">💬</span>
        Preguntarle a alguien de confianza
        <span className="sr-only"> (abre WhatsApp en otra ventana)</span>
      </a>
      <p className="soft trust__hint">
        Se abre WhatsApp con un mensaje ya escrito. Usted elige a quién enviarlo. Esta app no guarda ningún número.
      </p>
    </div>
  );
}
