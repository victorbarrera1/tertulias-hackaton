// Protección de datos desde el diseño: si la persona dice o escribe un dato personal
// (RUT, teléfono, tarjeta, correo), la conversación en pantalla no lo muestra.
// La asistente tampoco lo pide ni lo repite (ver docs/proteccion-de-datos.md).

export const HIDDEN = '[dato personal oculto]';

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
/** RUT chileno, con o sin puntos y guion: 11.111.111-1, 11111111-1. */
const RUT = /\b\d{1,2}\.?\d{3}\.?\d{3}\s?-\s?[\dkK]\b/g;
/** Números largos: teléfonos, tarjetas y cuentas. Un precio como 18.990 no entra. */
const LONG_NUMBER = /(?<![\d.])\+?\d(?:[ -]?\d){8,18}(?![\d.])/g;

export function maskPersonalData(text: string): string {
  return text.replace(EMAIL, HIDDEN).replace(RUT, HIDDEN).replace(LONG_NUMBER, HIDDEN);
}
