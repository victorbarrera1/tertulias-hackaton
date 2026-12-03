export type Screen =
  | 'inicio'
  | 'comparacion'
  | 'tienda'
  | 'guia'
  | 'tienda-prueba'
  | 'privacidad'
  | 'prueba'
  | 'familia'
  | 'compra'
  | 'pedido'
  | 'productos';

/** Tienda conocida. Solo se enlaza a tiendas de esta lista. */
export interface StoreInfo {
  name: string;
  /** Dominio real de la tienda, por ejemplo «falabella.com». */
  domain: string;
}

/** Un precio de la revisión guardada. Solo nombre, precio, enlace y hora. */
export interface Offer {
  id: string;
  store: string;
  /** Nombre del producto tal como lo publica la tienda. */
  title: string;
  /** Vendedor, si la página lo publica. La tienda también vende productos de otros comercios. */
  seller?: string;
  /** Precio para cualquier medio de pago, en pesos chilenos. */
  price: number;
  /** Costo de despacho. null si la tienda lo calcula según la comuna. */
  shipping: number | null;
  url: string;
  /** Cuándo se revisó el precio (fecha ISO). */
  capturedAt: string;
}

export interface CatalogProduct {
  id: string;
  name: string;
  icon: string;
  /** Otras palabras con las que una persona pide este producto. */
  keywords: string[];
  offers: Offer[];
}

export interface PriceSnapshot {
  capturedAt: string;
  method: string;
  /** Para qué comuna se anotó el despacho, si una persona lo revisó a mano. */
  shippingNote?: string;
  stores: Record<string, StoreInfo>;
  products: CatalogProduct[];
}

/** Una oferta con todo lo necesario para mostrarla. */
export interface RankedOffer extends Offer {
  storeName: string;
  domain: string;
  /** Precio más despacho. null si el despacho no se conoce: nunca se muestra el precio como total. */
  total: number | null;
  shippingKnown: boolean;
}

export type AgeRange = '60 a 69' | '70 a 79' | '80 o más';
export type AttemptMode = 'texto' | 'voz';

/** Un intento de la prueba con personas. No guarda nombres: solo un rango de edad. */
export interface Attempt {
  /** Número de la persona en la hoja: 1, 2, 3… */
  person: number;
  /** Número del intento de esa persona: 1, 2… */
  attempt: number;
  ageRange: AgeRange;
  seconds: number;
  /** Veces que tocó «Ayuda» en la página. */
  helpUsed: number;
  /** Veces que le pidió ayuda a otra persona. Lo anota quien acompaña. */
  humanHelp: number;
  /** Llegó hasta «Ir a la tienda», o compró aquí mismo con el permiso de la familia. */
  completed: boolean;
  /** Eligió una opción de menor precio. Con empate, todas las empatadas cuentan. */
  choseCheapest: boolean;
  mode: AttemptMode;
}
