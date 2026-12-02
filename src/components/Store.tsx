import { useMemo, useRef, useState, type ReactNode } from 'react';
import { categories, findProduct, products } from '../data/index.ts';
import {
  addToCart,
  cartHas,
  countItems,
  deliveryCost,
  removeFromCart,
  shippingDays,
  subtotal,
  total,
  type CartLine,
  type Delivery,
} from '../lib/cart.ts';
import { REAL_DOMAIN } from '../lib/practiceData.ts';
import { searchProducts } from '../lib/search.ts';
import { stopSpeaking } from '../lib/speech.ts';
import { STEP_NAMES, STEP_ORDER, stepNumber } from '../lib/steps.ts';
import type { StoreStep } from '../types.ts';
import { AddressBar } from './AddressBar.tsx';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { HelpDialog } from './HelpDialog.tsx';
import { PracticeStrip } from './PracticeStrip.tsx';
import { CartView } from './store/CartView.tsx';
import { DoneView } from './store/DoneView.tsx';
import { HomeView } from './store/HomeView.tsx';
import { PaymentView } from './store/PaymentView.tsx';
import { ProductView } from './store/ProductView.tsx';
import { ResultsView } from './store/ResultsView.tsx';
import { ShippingView } from './store/ShippingView.tsx';

type Listing =
  | { kind: 'all' }
  | { kind: 'search'; query: string }
  | { kind: 'category'; category: string };

export interface StoreResult {
  /** Llegó a la confirmación con el producto de la tarea en el carro. */
  completed: boolean;
  /** Veces que tocó «Ayuda». */
  helpUsed: number;
  /** Acciones que hizo en la tienda. */
  steps: number;
}

interface StoreProps {
  goal: string | null;
  targetProductId: string | null;
  orderNumber: string;
  continueLabel: string;
  onFinish: (result: StoreResult) => void;
  onExit: (result: StoreResult) => void;
}

function listingTitle(listing: Listing): string {
  if (listing.kind === 'search') return `Resultados para «${listing.query}»`;
  if (listing.kind === 'category') return `Categoría: ${listing.category}`;
  return 'Todos los productos';
}

/** La tienda de práctica: 7 pasos, de la búsqueda a la confirmación. */
export function Store({ goal, targetProductId, orderNumber, continueLabel, onFinish, onExit }: StoreProps) {
  const [step, setStep] = useState<StoreStep>('home');
  const [query, setQuery] = useState('');
  const [listing, setListing] = useState<Listing>({ kind: 'all' });
  const [productId, setProductId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [delivery, setDelivery] = useState<Delivery>('home');
  const [helpOpen, setHelpOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const stepsRef = useRef(0);
  const helpRef = useRef(0);

  const listed = useMemo(() => {
    if (listing.kind === 'search') return searchProducts(products, listing.query);
    if (listing.kind === 'category') return products.filter((item) => item.category === listing.category);
    return products;
  }, [listing]);

  const product = findProduct(productId);
  const productsTotal = subtotal(cart, products);
  const shippingCost = deliveryCost(delivery);
  const orderTotal = total(cart, products, delivery);
  const days = shippingDays(cart, products);

  /** Cada acción en la tienda cuenta como un paso. */
  const act = (next?: StoreStep) => {
    stopSpeaking();
    stepsRef.current += 1;
    if (next) setStep(next);
  };

  const buildResult = (finished: boolean): StoreResult => ({
    completed: finished && (targetProductId === null || cartHas(cart, targetProductId)),
    helpUsed: helpRef.current,
    steps: stepsRef.current,
  });

  const openHelp = () => {
    stopSpeaking();
    helpRef.current += 1;
    setHelpOpen(true);
  };

  const showListing = (next: Listing) => {
    setListing(next);
    act('results');
  };

  // Si por algún motivo no hay un producto elegido, se muestran los resultados.
  const shownStep: StoreStep = step === 'product' && !product ? 'results' : step;

  let view: ReactNode;
  switch (shownStep) {
    case 'home':
      view = (
        <HomeView
          query={query}
          categories={categories}
          onQueryChange={setQuery}
          onSearch={() => showListing(query.trim() ? { kind: 'search', query: query.trim() } : { kind: 'all' })}
          onCategory={(category) => showListing({ kind: 'category', category })}
          onAll={() => showListing({ kind: 'all' })}
        />
      );
      break;
    case 'product':
      view = product ? (
        <ProductView
          product={product}
          onAdd={() => {
            setCart((lines) => addToCart(lines, product.id));
            act('cart');
          }}
          onBack={() => act('results')}
        />
      ) : null;
      break;
    case 'results':
      view = (
        <ResultsView
          title={listingTitle(listing)}
          searched={listing.kind === 'search' ? listing.query : null}
          products={listed}
          targetProductId={targetProductId}
          onOpen={(id) => {
            setProductId(id);
            act('product');
          }}
          onAll={() => showListing({ kind: 'all' })}
          onBack={() => act('home')}
        />
      );
      break;
    case 'cart':
      view = (
        <CartView
          lines={cart}
          products={products}
          subtotal={productsTotal}
          onRemove={(id) => {
            setCart((lines) => removeFromCart(lines, id));
            act();
          }}
          onContinue={() => act('shipping')}
          onKeepShopping={() => act('home')}
        />
      );
      break;
    case 'shipping':
      view = (
        <ShippingView
          delivery={delivery}
          days={days}
          total={orderTotal}
          onDelivery={(next) => {
            setDelivery(next);
            act();
          }}
          onContinue={() => act('payment')}
          onBack={() => act('cart')}
        />
      );
      break;
    case 'payment':
      view = (
        <PaymentView
          subtotal={productsTotal}
          deliveryCost={shippingCost}
          total={orderTotal}
          onPay={() => act('done')}
          onBack={() => act('shipping')}
        />
      );
      break;
    case 'done':
      view = (
        <DoneView
          orderNumber={orderNumber}
          lines={cart}
          products={products}
          delivery={delivery}
          days={days}
          total={orderTotal}
          continueLabel={continueLabel}
          onContinue={() => {
            stopSpeaking();
            onFinish(buildResult(true));
          }}
        />
      );
      break;
  }

  const items = countItems(cart);
  const current = stepNumber(step);

  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <PracticeStrip>
        <button type="button" className="btn strip__help" onClick={openHelp}>
          Ayuda
        </button>
      </PracticeStrip>
      <AddressBar domain={REAL_DOMAIN} />

      <header className="store-header">
        <p className="store-logo">
          <span className="store-logo__mark" aria-hidden="true">
            TE
          </span>
          Tienda Escuela
        </p>
        {step !== 'done' && (
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => {
              if (step !== 'cart') act('cart');
            }}
          >
            <span aria-hidden="true">🛒 Carro ({items})</span>
            <span className="sr-only">
              Ver el carro. Tiene {items === 1 ? '1 producto' : `${items} productos`}.
            </span>
          </button>
        )}
      </header>

      {goal && (
        <p className="task">
          <strong>Su tarea:</strong> {goal}
        </p>
      )}

      <div className="steps">
        <p className="steps__text">
          Paso {current} de {STEP_ORDER.length}: <strong>{STEP_NAMES[step]}</strong>
        </p>
        <div className="steps__bar" aria-hidden="true">
          {STEP_ORDER.map((name, index) => (
            <span key={name} className={index < current ? 'steps__dot steps__dot--done' : 'steps__dot'} />
          ))}
        </div>
      </div>

      <main className="page" id="contenido" tabIndex={-1}>
        {view}
      </main>

      {step !== 'done' && (
        <footer className="store-footer">
          <button type="button" className="btn btn--secondary" onClick={() => setExitOpen(true)}>
            Salir de esta compra
          </button>
        </footer>
      )}

      {helpOpen && <HelpDialog step={step} goal={goal} onClose={() => setHelpOpen(false)} />}

      {exitOpen && (
        <ConfirmDialog
          title="¿Quiere salir de esta compra?"
          stayLabel="No, seguir comprando"
          goLabel="Sí, salir"
          onStay={() => setExitOpen(false)}
          onGo={() => {
            stopSpeaking();
            onExit(buildResult(false));
          }}
        >
          <p>Si sale ahora, esta compra de práctica queda sin terminar.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
