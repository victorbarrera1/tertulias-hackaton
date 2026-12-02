import type { Moment } from '../types.ts';

// Botón «Preguntarle a alguien de confianza». Abre WhatsApp con un mensaje ya
// escrito. La persona elige el contacto en WhatsApp: la app no guarda ni pide
// ningún número, y no envía nada por su cuenta.

const MAX_EXCERPT = 280;

function shorten(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : max).replace(/[\s,.;:]+$/, '')}…`;
}

/** Texto del aviso en una sola línea, sin comillas dobles. */
export function momentExcerpt(moment: Pick<Moment, 'title' | 'body'>): string {
  const title = moment.title.trim();
  const body = moment.body.replace(/\s*\n\s*/g, ' ').trim();
  const joined = /[.!?…]$/.test(title) ? `${title} ${body}` : `${title}. ${body}`;
  return shorten(joined.replace(/"/g, "'"), MAX_EXCERPT).replace(/[.\s]+$/, '');
}

export function trustMessage(moment: Pick<Moment, 'title' | 'body'>): string {
  return `Hola, estaba comprando en internet y me apareció esto: "${momentExcerpt(moment)}". ¿Me ayudas a revisarlo?`;
}

/** Enlace sin número de teléfono: WhatsApp pregunta a quién enviar el mensaje. */
export function trustLink(moment: Pick<Moment, 'title' | 'body'>): string {
  return `https://wa.me/?text=${encodeURIComponent(trustMessage(moment))}`;
}
