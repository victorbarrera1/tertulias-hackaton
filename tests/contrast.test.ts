import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  hexToRgb,
  meetsTextContrast,
  meetsUiContrast,
  relativeLuminance,
} from '../src/lib/contrast.ts';

describe('hexToRgb', () => {
  it('lee colores de 6 dígitos', () => {
    expect(hexToRgb('#14532d')).toEqual([20, 83, 45]);
  });

  it('lee colores de 3 dígitos', () => {
    expect(hexToRgb('#fff')).toEqual([255, 255, 255]);
    expect(hexToRgb('#0a3')).toEqual([0, 170, 51]);
  });

  it('acepta mayúsculas y espacios alrededor', () => {
    expect(hexToRgb('  #FFD400 ')).toEqual([255, 212, 0]);
  });

  it('rechaza un color mal escrito', () => {
    expect(() => hexToRgb('verde')).toThrow();
    expect(() => hexToRgb('#12345')).toThrow();
  });
});

describe('relativeLuminance', () => {
  it('da 0 para negro y 1 para blanco', () => {
    expect(relativeLuminance('#000000')).toBe(0);
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 10);
  });
});

describe('contrastRatio', () => {
  it('da 21 entre negro y blanco', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
  });

  it('da 1 entre dos colores iguales', () => {
    expect(contrastRatio('#14532d', '#14532d')).toBeCloseTo(1, 10);
  });

  it('no depende del orden de los colores', () => {
    expect(contrastRatio('#14532d', '#ffffff')).toBeCloseTo(contrastRatio('#ffffff', '#14532d'), 10);
  });

  it('coincide con valores conocidos de WCAG', () => {
    // #767676 sobre blanco es el gris más claro que pasa AA: 4,54:1.
    expect(contrastRatio('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
    // #777777 sobre blanco queda justo bajo el mínimo: 4,48:1.
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
});

describe('mínimos', () => {
  it('acepta texto con 4,5:1 o más y rechaza el resto', () => {
    expect(meetsTextContrast('#767676', '#ffffff')).toBe(true);
    expect(meetsTextContrast('#777777', '#ffffff')).toBe(false);
  });

  it('acepta bordes con 3:1 o más y rechaza el resto', () => {
    expect(meetsUiContrast('#949494', '#ffffff')).toBe(true);
    expect(meetsUiContrast('#999999', '#ffffff')).toBe(false);
  });
});
