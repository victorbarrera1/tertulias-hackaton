import type { RankedOffer, CatalogProduct } from '../types.ts';

// Guía para comprar: la compra continúa después del enlace a la tienda.
//
// Quién mueve la plata: la persona le paga al vendedor, en la página de la tienda, con un medio
// que ella ya tiene. Esta página no recibe fondos, no guarda tarjetas y no ve la pantalla de la
// tienda. Por eso la guía es general, da un paso a la vez y la persona cuenta dónde va.
//
// Tres cosas distintas, que nunca se mezclan:
//   1. El clic hacia la tienda (la persona salió por el enlace).
//   2. Lo que la persona informa al volver («vi la confirmación», «quedó pendiente»…).
//   3. La confirmación de la tienda. Solo existe en la tienda de prueba del equipo:
//      con una tienda externa no hay forma de saberlo.

/** Fecha en que una persona del equipo revisó estos textos. La guía es general, no de una tienda. */
export const GUIDE_REVIEWED = '3 de diciembre de 2026';

export type GuideStep = 'antes' | 'volver' | 'carro' | 'despacho' | 'pago' | 'despues' | 'fin';
export type Declared = 'vio-confirmacion' | 'pendiente' | 'necesita-ayuda' | 'dejo-la-compra';

/** Dónde va la compra. Se guarda solo en este aparato. No tiene datos personales ni de pago. */
export interface GuideState {
  product: string;
  title: string;
  store: string;
  domain: string;
  url: string;
  price: number;
  step: GuideStep;
  /** La persona salió por el enlace de la tienda. */
  clickedOut: boolean;
  /** Lo que la persona informó al volver. No es una confirmación de la tienda. */
  declared: Declared | null;
}

/** Registro para medir. Cada dato se mide por separado. */
export interface PurchaseRecord {
  product: string;
  store: string;
  /** true si es la tienda de prueba del equipo. */
  test: boolean;
  clickedOut: boolean;
  declared: Declared | null;
  /** true o false solo en la tienda de prueba. null: con una tienda externa no se puede saber. */
  confirmedByStore: boolean | null;
}

export function startGuide(product: CatalogProduct, offer: RankedOffer): GuideState {
  return {
    product: product.name,
    title: offer.title,
    store: offer.storeName,
    domain: offer.domain,
    url: offer.url,
    price: offer.price,
    step: 'antes',
    clickedOut: false,
    declared: null,
  };
}

export interface StepText {
  title: string;
  /** Una sola instrucción por paso. */
  instruction: string;
  /** Un detalle corto, si hace falta. */
  detail?: string;
}

export const STEP_TEXT: Record<'antes' | 'carro' | 'despacho' | 'pago', StepText> = {
  antes: {
    title: 'Antes de abrir la tienda',
    instruction: 'Al abrir la tienda, revise que sea el modelo que eligió. Después busque cómo agregarlo al carro.',
    detail:
      'La tienda se abre en otra pestaña. Para volver aquí, busque la pestaña que dice Dónde Conviene. Aquí queda guardado dónde va.',
  },
  carro: {
    title: 'En el carro',
    instruction: 'Abra el carro y revise que esté solo el producto que eligió, y una sola unidad.',
    detail: 'En algunas tiendas el carro se llama bolsa de compras.',
  },
  despacho: {
    title: 'En el despacho',
    instruction: 'Elija cómo quiere recibir el producto y mire cuánto suma al total.',
    detail:
      'Despacho a domicilio: se lo llevan a su casa y suele tener un costo. Retiro en tienda: usted lo va a buscar y suele ser gratis.',
  },
  pago: {
    title: 'En el pago',
    instruction:
      'Revise el total en la tienda. Si está de acuerdo, confirme usted. Los datos de pago se escriben únicamente en la página oficial.',
    detail: 'Si el total pasa de lo que quería gastar, puede volver a comparar o dejar la compra. No pasa nada.',
  },
};

const ORDER: GuideStep[] = ['antes', 'carro', 'despacho', 'pago', 'despues'];

/** El paso que sigue, de uno en uno. */
export function nextStep(step: GuideStep): GuideStep {
  const index = ORDER.indexOf(step);
  if (index === -1 || index === ORDER.length - 1) return 'despues';
  return ORDER[index + 1];
}

/** En estos pasos el micrófono debe estar apagado: la persona escribe tarjeta, claves o códigos. */
export function micMustBeOff(step: GuideStep): boolean {
  return step === 'pago';
}

export const DECLARED_LABEL: Record<Declared, string> = {
  'vio-confirmacion': 'La persona informó que vio la confirmación',
  pendiente: 'La persona informó que el pago quedó pendiente',
  'necesita-ayuda': 'La persona informó que necesita ayuda',
  'dejo-la-compra': 'La persona informó que dejó la compra',
};

/** Qué hacer después, según lo que la persona informa. */
export const DECLARED_ADVICE: Record<Declared, string> = {
  'vio-confirmacion':
    'Anotamos que usted nos informó que vio la confirmación. Guarde el número de pedido y el comprobante que le envía la tienda.',
  pendiente:
    'No pague de nuevo todavía. Entre a la tienda, busque Mis pedidos y revise su comprobante o su banco. Así evita pagar dos veces.',
  'necesita-ayuda':
    'Use el canal de ayuda oficial de la tienda, el que aparece en su página. Tenga a mano el número de pedido. Nunca entregue una clave a quien la llame.',
  'dejo-la-compra': 'Está bien dejar una compra. No se cobró nada mientras usted no haya confirmado el pago en la tienda.',
};

/** Dudas frecuentes. Respuestas generales: no son la guía de una tienda en particular. */
export const GLOSSARY: { question: string; answer: string }[] = [
  {
    question: '¿Qué es retiro en tienda?',
    answer: 'Usted compra por internet y va a buscar el producto a una tienda. Suele ser gratis. Lleve su carné y el número de pedido.',
  },
  {
    question: '¿Qué es despacho a domicilio?',
    answer: 'La tienda le lleva el producto a su casa. Suele tener un costo, que cambia según la comuna.',
  },
  {
    question: '¿Qué medios de pago puedo usar?',
    answer: 'Cada tienda muestra los suyos: tarjeta de débito, tarjeta de crédito y otros. Use uno que usted ya tenga. Esta página no cobra ni guarda tarjetas.',
  },
  {
    question: '¿Qué es pagar en cuotas?',
    answer: 'Es pagar con tarjeta de crédito en varios meses. Puede tener intereses. Revise el total final antes de aceptar.',
  },
  {
    question: 'El banco me pide una clave o un código',
    answer: 'Es normal al pagar. Escríbalo solo en la página del banco o de la tienda. Nunca se lo dicte a nadie, tampoco a Javiera.',
  },
  {
    question: '¿Cómo sé que la compra quedó hecha?',
    answer: 'La tienda muestra una página de confirmación con un número de pedido y le envía un comprobante. Si no la ve, revise Mis pedidos antes de pagar de nuevo.',
  },
];

/** Texto corto para que la asistente sepa qué hay en pantalla. Sin datos personales. */
export function guideContext(guide: GuideState): string {
  const where = `Guía de compra: ${guide.title}, en ${guide.store}.`;
  if (guide.step === 'antes' || guide.step === 'carro' || guide.step === 'despacho' || guide.step === 'pago') {
    return `${where} Paso en pantalla: ${STEP_TEXT[guide.step].title}. Instrucción: ${STEP_TEXT[guide.step].instruction}`;
  }
  if (guide.step === 'volver') return `${where} La persona volvió de la tienda. Pregunte en qué parte quedó: carro, despacho o pago.`;
  if (guide.step === 'despues') return `${where} Pregunte cómo le fue: vio la confirmación, quedó pendiente o necesita ayuda.`;
  return `${where} La guía terminó.`;
}

export function toRecord(guide: GuideState): PurchaseRecord {
  return {
    product: guide.product,
    store: guide.store,
    test: false,
    clickedOut: guide.clickedOut,
    declared: guide.declared,
    confirmedByStore: null,
  };
}

/** Resultado en palabras, para la hoja del equipo. Cada medida va por separado. */
export function purchaseSummary(records: PurchaseRecord[]): string[] {
  if (records.length === 0) return ['Todavía no hay compras guiadas anotadas.'];
  const real = records.filter((record) => !record.test);
  const test = records.filter((record) => record.test);
  const lines: string[] = [];
  if (real.length > 0) {
    lines.push(
      `Tiendas reales: ${real.filter((record) => record.clickedOut).length} de ${real.length} salieron por el enlace de la tienda.`,
      `${real.filter((record) => record.declared === 'vio-confirmacion').length} informaron que vieron la confirmación. No hay confirmación de la tienda: es lo que dijo la persona.`,
    );
  }
  if (test.length > 0) {
    lines.push(
      `Tienda de prueba: ${test.filter((record) => record.confirmedByStore === true).length} de ${test.length} terminaron con el pago de prueba aprobado y confirmado por la tienda de prueba.`,
    );
  }
  return lines;
}
