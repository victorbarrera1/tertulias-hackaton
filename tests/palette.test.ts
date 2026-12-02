import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, MIN_TEXT_CONTRAST, MIN_UI_CONTRAST } from '../src/lib/contrast.ts';
import { palette, textPairs, uiPairs } from '../src/lib/palette.ts';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

/** Lee las variables --c-* que están en src/styles.css. */
function readCssColors(source: string): Record<string, string> {
  const colors: Record<string, string> = {};
  for (const match of source.matchAll(/--(c-[a-z-]+):\s*(#[0-9a-fA-F]{3,6})\s*;/g)) {
    colors[match[1]] = match[2].toLowerCase();
  }
  return colors;
}

describe('paleta', () => {
  const cssColors = readCssColors(css);

  it('tiene los mismos colores en styles.css y en palette.ts', () => {
    expect(cssColors).toEqual(palette);
  });

  it.each(textPairs)('texto con 4,5:1 o más: $use ($fg sobre $bg)', ({ fg, bg }) => {
    const ratio = contrastRatio(palette[fg], palette[bg]);
    expect(ratio).toBeGreaterThanOrEqual(MIN_TEXT_CONTRAST);
  });

  it.each(uiPairs)('borde o foco con 3:1 o más: $use ($fg sobre $bg)', ({ fg, bg }) => {
    const ratio = contrastRatio(palette[fg], palette[bg]);
    expect(ratio).toBeGreaterThanOrEqual(MIN_UI_CONTRAST);
  });

  it('usa un verde oscuro con texto blanco en los botones', () => {
    expect(contrastRatio(palette['c-on-brand'], palette['c-brand'])).toBeGreaterThanOrEqual(7);
  });
});

describe('tamaños mínimos en styles.css', () => {
  it('usa un texto base de 20 px o más (125% de 16 px)', () => {
    expect(css).toMatch(/html\s*\{[^}]*font-size:\s*125%/);
  });

  it('usa un interlineado de 1,5', () => {
    expect(css).toMatch(/body\s*\{[^}]*line-height:\s*1\.5/);
  });

  it('define botones de 56 px de alto o más', () => {
    expect(css).toMatch(/--tap:\s*56px/);
  });

  it('respeta prefers-reduced-motion', () => {
    expect(css).toMatch(/@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  });
});
