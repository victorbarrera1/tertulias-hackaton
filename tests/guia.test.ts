import { describe, expect, it } from 'vitest';
import { products, stores } from '../src/data/index.ts';
import { rankOffers } from '../src/lib/compare.ts';
import {
  DECLARED_ADVICE,
  DECLARED_LABEL,
  GLOSSARY,
  guideContext,
  micMustBeOff,
  nextStep,
  purchaseSummary,
  startGuide,
  STEP_TEXT,
  toRecord,
  type GuideState,
  type PurchaseRecord,
} from '../src/lib/guide.ts';
import { parseState } from '../src/lib/storage.ts';
import { runTool } from '../src/lib/voiceTools.ts';

const product = products[0];
const offer = rankOffers(product, stores)[0];
const guide: GuideState = startGuide(product, offer);

describe('guía para comprar', () => {
  it('parte antes de abrir la tienda, sin clic y sin resultado', () => {
    expect(guide.step).toBe('antes');
    expect(guide.clickedOut).toBe(false);
    expect(guide.declared).toBeNull();
    expect(guide.url).toBe(offer.url);
    expect(Object.keys(guide).sort()).toEqual(
      ['clickedOut', 'declared', 'domain', 'price', 'product', 'step', 'store', 'title', 'url'],
    );
  });

  it('da un paso a la vez, en orden', () => {
    expect(nextStep('antes')).toBe('carro');
    expect(nextStep('carro')).toBe('despacho');
    expect(nextStep('despacho')).toBe('pago');
    expect(nextStep('pago')).toBe('despues');
    expect(nextStep('volver')).toBe('despues');
  });

  it('en el pago, el micrófono debe estar apagado', () => {
    expect(micMustBeOff('pago')).toBe(true);
    for (const step of ['antes', 'volver', 'carro', 'despacho', 'despues', 'fin'] as const) {
      expect(micMustBeOff(step), step).toBe(false);
    }
  });

  it('el paso del pago dice dónde se escriben los datos y que confirma la persona', () => {
    expect(STEP_TEXT.pago.instruction).toContain('confirme usted');
    expect(STEP_TEXT.pago.instruction).toContain('únicamente en la página oficial');
    expect(STEP_TEXT.antes.detail).toContain('Para volver aquí');
  });

  it('ningún texto de la guía pide datos de pago ni promete seguridad', () => {
    const texts = [
      ...Object.values(STEP_TEXT).flatMap((step) => [step.instruction, step.detail ?? '']),
      ...Object.values(DECLARED_ADVICE),
      ...GLOSSARY.flatMap((item) => [item.question, item.answer]),
    ];
    for (const text of texts) {
      expect(text).not.toMatch(/díganos|escríbanos|ingrese aquí|es seguro/i);
    }
    expect(GLOSSARY.some((item) => item.question.includes('retiro'))).toBe(true);
  });

  it('lo que la persona informa nunca se llama confirmación de la tienda', () => {
    for (const label of Object.values(DECLARED_LABEL)) expect(label).toMatch(/^La persona informó/);
    const done: GuideState = { ...guide, clickedOut: true, declared: 'vio-confirmacion', step: 'fin' };
    const record = toRecord(done);
    expect(record.clickedOut).toBe(true);
    expect(record.declared).toBe('vio-confirmacion');
    expect(record.confirmedByStore).toBeNull();
    expect(record.test).toBe(false);
  });

  it('mide por separado el clic, lo informado y la confirmación de la tienda de prueba', () => {
    const records: PurchaseRecord[] = [
      { product: 'A', store: 'Falabella', test: false, clickedOut: true, declared: 'vio-confirmacion', confirmedByStore: null },
      { product: 'B', store: 'Paris', test: false, clickedOut: true, declared: 'pendiente', confirmedByStore: null },
      { product: 'C', store: 'Sodimac', test: false, clickedOut: false, declared: 'dejo-la-compra', confirmedByStore: null },
      { product: 'D', store: 'Tienda de prueba', test: true, clickedOut: false, declared: null, confirmedByStore: true },
      { product: 'D', store: 'Tienda de prueba', test: true, clickedOut: false, declared: null, confirmedByStore: false },
    ];
    const lines = purchaseSummary(records);
    expect(lines[0]).toBe('Tiendas reales: 2 de 3 salieron por el enlace de la tienda.');
    expect(lines[1]).toContain('1 informaron que vieron la confirmación');
    expect(lines[1]).toContain('No hay confirmación de la tienda');
    expect(lines[2]).toContain('1 de 2 terminaron con el pago de prueba aprobado');
    expect(purchaseSummary([])).toEqual(['Todavía no hay compras guiadas anotadas.']);
  });

  it('le cuenta a la asistente qué paso hay en pantalla, sin enlaces', () => {
    expect(guideContext({ ...guide, step: 'carro' })).toContain('Paso en pantalla: En el carro');
    expect(guideContext({ ...guide, step: 'volver' })).toContain('en qué parte quedó');
    for (const step of ['antes', 'volver', 'carro', 'despacho', 'pago', 'despues', 'fin'] as const) {
      expect(guideContext({ ...guide, step })).not.toMatch(/https?:/);
    }
  });

  it('la guía se guarda y se recupera; una guía dañada se descarta', () => {
    const saved = parseState(JSON.stringify({ guide: { ...guide, step: 'despacho', clickedOut: true } }));
    expect(saved.guide?.step).toBe('despacho');
    expect(parseState(JSON.stringify({ guide: { ...guide, step: 'inventado' } })).guide).toBeNull();
    expect(parseState(JSON.stringify({ guide: { ...guide, url: 'http://sitio-falso.shop' } })).guide).toBeNull();
    // Un campo que no corresponde nunca se conserva.
    expect(parseState(JSON.stringify({ guide: { ...guide, tarjeta: '4111' } })).guide).not.toHaveProperty('tarjeta');
  });

  it('la asistente puede abrir la guía y la tienda de prueba, solo con una oferta válida', () => {
    const catalog = { products, stores, capturedAt: '2026-12-03T01:30:00.000Z' };
    expect(runTool('navigateTo', catalog, { screen: 'guia', offerId: offer.id }).effect).toEqual({
      kind: 'guide', productId: product.id, offerId: offer.id,
    });
    expect(runTool('navigateTo', catalog, { screen: 'tienda-prueba', offerId: offer.id }).effect.kind).toBe('practice');
    expect(runTool('navigateTo', catalog, { screen: 'guia-pago', offerId: offer.id }).effect).toEqual({
      kind: 'guide', productId: product.id, offerId: offer.id, step: 'pago',
    });
    expect(runTool('navigateTo', catalog, { screen: 'guia-carro' }).effect.kind).toBe('none');
    expect(runTool('navigateTo', catalog, { screen: 'guia-inventado', offerId: offer.id }).effect.kind).toBe('none');
    expect(runTool('navigateTo', catalog, { screen: 'guia' }).effect.kind).toBe('none');
    expect(runTool('navigateTo', catalog, { screen: 'guia', offerId: 'inventado' }).effect.kind).toBe('none');
  });
});
