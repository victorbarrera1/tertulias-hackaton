// Precios en palabras, para la voz: 19990 se dice «diecinueve mil novecientos noventa pesos».
// Una voz que lee «$19.990» puede decir «diecinueve punto novecientos noventa».

const UNITS = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
  'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis',
  'veintisiete', 'veintiocho', 'veintinueve',
];
const TENS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const HUNDREDS = [
  '', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos',
  'setecientos', 'ochocientos', 'novecientos',
];

function below1000(n: number): string {
  if (n === 0) return '';
  if (n === 100) return 'cien';
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundreds > 0) parts.push(HUNDREDS[hundreds]);
  if (rest > 0) {
    if (rest < 30) {
      parts.push(UNITS[rest]);
    } else {
      const tens = Math.floor(rest / 10);
      const units = rest % 10;
      parts.push(units === 0 ? TENS[tens] : `${TENS[tens]} y ${UNITS[units]}`);
    }
  }
  return parts.join(' ');
}

/** «uno» pasa a «un» antes de «mil», «millones» o «pesos»: veintiuno → veintiún. */
function shortOne(text: string): string {
  return text.replace(/veintiuno$/, 'veintiún').replace(/uno$/, 'un');
}

/** Número entero en palabras, hasta 999.999.999. */
export function numberToWords(value: number): string {
  const n = Math.round(Math.abs(value));
  if (n === 0) return 'cero';
  if (n > 999_999_999) return String(n);
  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1000);
  const rest = n % 1000;
  const parts: string[] = [];
  if (millions === 1) parts.push('un millón');
  else if (millions > 1) parts.push(`${shortOne(below1000(millions))} millones`);
  if (thousands === 1) parts.push('mil');
  else if (thousands > 1) parts.push(`${shortOne(below1000(thousands))} mil`);
  if (rest > 0) parts.push(below1000(rest));
  return parts.join(' ');
}

/** Precio en palabras: 19990 → «diecinueve mil novecientos noventa pesos». */
export function priceInWords(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 1) return 'un peso';
  const exactMillions = n >= 1_000_000 && n % 1_000_000 === 0;
  return `${shortOne(numberToWords(n))}${exactMillions ? ' de' : ''} pesos`;
}
