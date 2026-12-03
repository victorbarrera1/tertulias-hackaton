// Paleta de Tienda Escuela. Estos valores son los mismos que las variables --c-* de
// src/styles.css. La prueba tests/palette.test.ts comprueba que coincidan y que cada
// par de colores cumpla el contraste mínimo.

export const palette = {
  'c-bg': '#f5f5f7',
  'c-surface': '#ffffff',
  'c-text': '#12261a',
  'c-text-soft': '#3a4d41',
  'c-brand': '#14532d',
  'c-brand-dark': '#0d3b20',
  'c-on-brand': '#ffffff',
  'c-brand-soft': '#dff3e4',
  'c-border': '#587264',
  'c-strip-bg': '#fff3bf',
  'c-strip-text': '#2b2100',
  'c-ok-bg': '#e1f5e6',
  'c-ok-text': '#0e3f22',
  'c-miss-bg': '#fdeceb',
  'c-miss-text': '#7c1811',
  'c-mark-bg': '#ffef99',
  'c-mark-text': '#2b2100',
  'c-focus-inner': '#0b1f14',
  'c-focus-outer': '#ffd400',
  'c-ad-bg': '#ffe08a',
  'c-ad-text': '#3a1d00',
  'c-mail-bg': '#eef2f5',
  'c-mail-text': '#1c2730',
  'c-bubble-bg': '#e9eef0',
  'c-wa-bg': '#e6f4d7',
  'c-tile-blue': '#1d4ed8',
  'c-tile-red': '#b42318',
  'c-tile-purple': '#6d28d9',
  'c-tile-teal': '#0f766e',
  'c-tile-orange': '#b93d0b',
  'c-tile-pink': '#be185d',
} as const;

export type ColorName = keyof typeof palette;

export interface ColorPair {
  /** Dónde se usa este par. */
  use: string;
  fg: ColorName;
  bg: ColorName;
}

/** Pares de texto sobre fondo. Mínimo 4,5:1. */
export const textPairs: ColorPair[] = [
  { use: 'Texto sobre el fondo de la página', fg: 'c-text', bg: 'c-bg' },
  { use: 'Texto sobre tarjetas blancas', fg: 'c-text', bg: 'c-surface' },
  { use: 'Texto secundario sobre el fondo', fg: 'c-text-soft', bg: 'c-bg' },
  { use: 'Texto secundario sobre tarjetas', fg: 'c-text-soft', bg: 'c-surface' },
  { use: 'Texto secundario sobre verde claro', fg: 'c-text-soft', bg: 'c-brand-soft' },
  { use: 'Texto sobre verde claro', fg: 'c-text', bg: 'c-brand-soft' },
  { use: 'Botón principal', fg: 'c-on-brand', bg: 'c-brand' },
  { use: 'Botón principal al pasar el cursor y caja del guía', fg: 'c-on-brand', bg: 'c-brand-dark' },
  { use: 'Botón secundario', fg: 'c-brand', bg: 'c-surface' },
  { use: 'Botón secundario al pasar el cursor', fg: 'c-brand', bg: 'c-brand-soft' },
  { use: 'Texto verde sobre el fondo', fg: 'c-brand', bg: 'c-bg' },
  { use: 'Franja de práctica', fg: 'c-strip-text', bg: 'c-strip-bg' },
  { use: 'Respuesta acertada', fg: 'c-ok-text', bg: 'c-ok-bg' },
  { use: 'Respuesta no acertada', fg: 'c-miss-text', bg: 'c-miss-bg' },
  { use: 'Señal marcada en el texto', fg: 'c-mark-text', bg: 'c-mark-bg' },
  { use: 'Ventana de oferta', fg: 'c-ad-text', bg: 'c-ad-bg' },
  { use: 'Correo', fg: 'c-mail-text', bg: 'c-mail-bg' },
  { use: 'Barra de dirección simulada', fg: 'c-text', bg: 'c-mail-bg' },
  { use: 'Aviso de datos de práctica', fg: 'c-strip-text', bg: 'c-strip-bg' },
  { use: 'Elemento resaltado por el guía', fg: 'c-text', bg: 'c-mark-bg' },
  { use: 'Burbuja de chat', fg: 'c-text', bg: 'c-bubble-bg' },
  { use: 'Burbuja de mensaje', fg: 'c-text', bg: 'c-wa-bg' },
  { use: 'Etiqueta del guía sobre el borde', fg: 'c-on-brand', bg: 'c-brand-dark' },
  { use: 'Botones blancos dentro de la caja del guía', fg: 'c-brand-dark', bg: 'c-surface' },
  { use: 'Botones de la caja del guía al pasar el cursor', fg: 'c-brand-dark', bg: 'c-brand-soft' },
  { use: 'Etiqueta «Anuncio» (colores invertidos)', fg: 'c-ad-bg', bg: 'c-ad-text' },
  { use: 'Señal marcada dentro de una oferta', fg: 'c-mark-text', bg: 'c-ad-bg' },
  { use: 'Ícono ✓ sobre verde', fg: 'c-on-brand', bg: 'c-ok-text' },
  { use: 'Ícono ✗ sobre rojo oscuro', fg: 'c-on-brand', bg: 'c-miss-text' },
  { use: 'Texto de ayuda de cada respuesta', fg: 'c-text-soft', bg: 'c-surface' },
  { use: 'Aviso que llegó después de comprar', fg: 'c-strip-text', bg: 'c-strip-bg' },
  { use: 'Encabezado de la tabla de avance', fg: 'c-text', bg: 'c-brand-soft' },
  { use: 'Rótulo «Opción 1» sobre verde claro', fg: 'c-brand', bg: 'c-brand-soft' },
  { use: 'Botón apagado', fg: 'c-text-soft', bg: 'c-bubble-bg' },
  { use: 'Micrófono apagado', fg: 'c-text', bg: 'c-bubble-bg' },
  { use: 'Micrófono encendido', fg: 'c-strip-text', bg: 'c-strip-bg' },
  { use: 'Aviso «Listo» sobre el fondo', fg: 'c-ok-text', bg: 'c-bg' },
  { use: 'Cuadro azul del menú de productos', fg: 'c-on-brand', bg: 'c-tile-blue' },
  { use: 'Cuadro rojo del menú de productos', fg: 'c-on-brand', bg: 'c-tile-red' },
  { use: 'Cuadro morado del menú de productos', fg: 'c-on-brand', bg: 'c-tile-purple' },
  { use: 'Cuadro verde azulado del menú de productos', fg: 'c-on-brand', bg: 'c-tile-teal' },
  { use: 'Cuadro naranjo del menú de productos', fg: 'c-on-brand', bg: 'c-tile-orange' },
  { use: 'Cuadro rosado del menú de productos', fg: 'c-on-brand', bg: 'c-tile-pink' },
  { use: 'Aviso «Listo» sobre tarjetas', fg: 'c-ok-text', bg: 'c-surface' },
  { use: 'Lo que dijo la persona, en la conversación', fg: 'c-text', bg: 'c-wa-bg' },
  { use: 'Micrófono blanco sobre el círculo verde', fg: 'c-on-brand', bg: 'c-brand' },
  { use: 'Aviso de problema: círculo oscuro sobre amarillo', fg: 'c-strip-bg', bg: 'c-strip-text' },
  { use: 'Botón «Terminar» y botón «No»', fg: 'c-text', bg: 'c-surface' },
  { use: 'Estado de la conversación en la barra', fg: 'c-brand', bg: 'c-surface' },
];

/** Pares de bordes y foco. Mínimo 3:1. */
export const uiPairs: ColorPair[] = [
  { use: 'Borde de campos sobre blanco', fg: 'c-border', bg: 'c-surface' },
  { use: 'Borde de tarjetas sobre el fondo', fg: 'c-border', bg: 'c-bg' },
  { use: 'Borde del botón sobre el fondo', fg: 'c-brand', bg: 'c-bg' },
  { use: 'Botón de ayuda sobre la franja', fg: 'c-brand', bg: 'c-strip-bg' },
  { use: 'Foco (anillo oscuro) sobre blanco', fg: 'c-focus-inner', bg: 'c-surface' },
  { use: 'Foco (anillo oscuro) sobre el fondo', fg: 'c-focus-inner', bg: 'c-bg' },
  { use: 'Foco (anillo oscuro) sobre la franja', fg: 'c-focus-inner', bg: 'c-strip-bg' },
  { use: 'Foco (anillo amarillo) sobre verde', fg: 'c-focus-outer', bg: 'c-brand' },
  { use: 'Foco (anillo amarillo) sobre verde oscuro', fg: 'c-focus-outer', bg: 'c-brand-dark' },
  { use: 'Borde del resaltado del guía sobre blanco', fg: 'c-brand-dark', bg: 'c-surface' },
  { use: 'Cuadro azul sobre el fondo', fg: 'c-tile-blue', bg: 'c-bg' },
  { use: 'Cuadro rojo sobre el fondo', fg: 'c-tile-red', bg: 'c-bg' },
  { use: 'Cuadro morado sobre el fondo', fg: 'c-tile-purple', bg: 'c-bg' },
  { use: 'Cuadro verde azulado sobre el fondo', fg: 'c-tile-teal', bg: 'c-bg' },
  { use: 'Cuadro naranjo sobre el fondo', fg: 'c-tile-orange', bg: 'c-bg' },
  { use: 'Cuadro rosado sobre el fondo', fg: 'c-tile-pink', bg: 'c-bg' },
];
