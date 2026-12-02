// Contraste de color según WCAG 2.x (se usa como referencia, no como certificación).
// https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio

export type Rgb = [number, number, number];

/** Convierte "#abc" o "#aabbcc" en [r, g, b] con valores de 0 a 255. */
export function hexToRgb(hex: string): Rgb {
  const value = hex.trim().replace(/^#/, '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    throw new Error(`Color no válido: "${hex}". Use el formato #rgb o #rrggbb.`);
  }
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function channelToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Luminancia relativa: 0 es negro y 1 es blanco. */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channelToLinear(r) + 0.7152 * channelToLinear(g) + 0.0722 * channelToLinear(b);
}

/** Razón de contraste entre dos colores: de 1 (iguales) a 21 (negro sobre blanco). */
export function contrastRatio(colorA: string, colorB: string): number {
  const a = relativeLuminance(colorA);
  const b = relativeLuminance(colorB);
  const lighter = Math.max(a, b);
  const darker = Math.min(a, b);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Texto normal: 4,5:1 o más. */
export const MIN_TEXT_CONTRAST = 4.5;
/** Bordes, íconos y foco: 3:1 o más. */
export const MIN_UI_CONTRAST = 3;

export function meetsTextContrast(foreground: string, background: string): boolean {
  return contrastRatio(foreground, background) >= MIN_TEXT_CONTRAST;
}

export function meetsUiContrast(foreground: string, background: string): boolean {
  return contrastRatio(foreground, background) >= MIN_UI_CONTRAST;
}
