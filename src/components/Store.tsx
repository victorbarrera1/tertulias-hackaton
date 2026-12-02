import { useMemo, useRef, useState, type ReactNode } from 'react';
import { categories, findProduct, guideHintFor, products, uiTexts } from '../data/index.ts';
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
import { GuideContext } from '../lib/guideContext.ts';
import { CHANNEL_INFO } from '../lib/labels.ts';
import { REAL_DOMAIN } from '../lib/practiceData.ts';
import { searchProducts } from '../lib/search.ts';
import { stopSpeaking } from '../lib/speech.ts';
import { STEP_NAMES, STEP_ORDER, stepNumber } from '../lib/steps.ts';
import type { Answer, Moment, MomentAnswer, StoreStep } from '../types.ts';
import { AddressBar } from './AddressBar.tsx';
import { ConfirmDialog } from './ConfirmDialog.tsx';
import { GuideBox } from './GuideBox.tsx';
import { HelpDialog } from './HelpDialog.tsx';
import { MomentDialog } from './MomentDialog.tsx';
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
  /** Qué respondió en cada momento. */
  answers: MomentAnswer[];
}

interface StoreProps {
  goal: string;
  targetProductId: string;
  orderNumber: string;
  /** Práctica: el guía dice qué hacer en cada paso. */
  guided: boolean;
  /** Momentos de esta compra. Cada uno aparece al llegar a su paso. */
  moments: Moment[];
  /** Práctica: después de cada respuesta se explica. En las pruebas no. */
  explain: boolean;
  continueLabel: string;
  /** Qué pasa si la persona sale antes de terminar. */
  exitNote: string;
  onFinish: (result: StoreResult) => void;
  onExit: (result: StoreResult) => void;
}

/**
 * En estos pasos el aviso no tapa la pantalla al llegar: la persona primero ve
 * la página (por ejemplo, su número de pedido) y después abre el aviso.
 */
const STEPS_WITH_NOTICE: StoreStep[] = ['done'];

function listingTitle(listing: Listing): string {
  if (listing.kind === 'search') return `Resultados para «${listing.query}»`;
  if (listing.kind === 'category') return `Categoría: ${listing.category}`;
  return 'Todos los productos';
}

/** La tienda de práctica: 7 pasos, de la búsqueda a la confirmación. */
export function Store({
  goal,
  targetProductId,
  orderNumber,
  guided,
  moments,
  explain,
  continueLabel,
  exitNote,
  onFinish,
  onExit,
}: StoreProps) {
  const [step, setStep] = useState<StoreStep>('home');
  const [query, setQuery] = useState('');
  const [listing, setListing] = useState<Listing>({ kind: 'all' });
  const [productId, setProductId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [delivery, setDelivery] = useState<Delivery>('home');
  const [helpOpen, setHelpOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);
  const [answers, setAnswers] = useState<MomentAnswer[]>([]);
  const [closedIds, setClosedIds] = useState<string[]>([]);
  const [openedId, setOpenedId] = useState<string | null>(null);
  const [domain, setDomain] = useState(REAL_DOMAIN);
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

  // Si por algún motivo no hay un producto elegido, se muestran los resultados.
  const shownStep: StoreStep = step === 'product' && !product ? 'results' : step;

  // --- Momentos -------------------------------------------------------------
  const pendingHere = moments.filter((moment) => moment.atStep === shownStep && !closedIds.includes(moment.id));
  const waitsForTap = STEPS_WITH_NOTICE.includes(shownStep);
  const nextMoment = pendingHere[0];
  const candidate = waitsForTap ? pendingHere.find((moment) => moment.id === openedId) : nextMoment;
  const activeMoment = helpOpen || exitOpen ? undefined : candidate;
  const notice = waitsForTap && nextMoment && !activeMoment ? nextMoment : undefined;

  const handleAnswer = (moment: Moment, answer: Answer) => {
    stopSpeaking();
    setAnswers((list) => [...list, { momentId: moment.id, answer, verdict: moment.verdict }]);
    // «Seguir» en una tienda copia: la barra de dirección cambia al dominio falso.
    if (answer === 'continue' && moment.fakeDomain) setDomain(moment.fakeDomain);
  };

  const closeMoment = (moment: Moment) => {
    stopSpeaking();
    setClosedIds((list) => [...list, moment.id]);
    setOpenedId(null);
    // En la práctica, después de la explicación se vuelve a la tienda de práctica.
    if (explain) setDomain(REAL_DOMAIN);
  };

  // --- Qué hacer en este paso (para el guía y para «Ayuda») ------------------
  const hint = guideHintFor(shownStep);
  let instruction = hint?.instruction ?? '';
  let guideTarget = hint?.target ?? '';
  if (notice) {
    instruction = uiTexts.guide.openNotice;
    guideTarget = 'open-notice';
  } else if (shownStep === 'results' && !listed.some((item) => item.id === targetProductId)) {
    instruction = uiTexts.guide.noTarget;
    guideTarget = 'back-home';
  } else if (shownStep === 'product' && product && product.id !== targetProductId) {
    instruction = uiTexts.guide.wrongProduct;
    guideTarget = 'back-to-results';
  } else if (shownStep === 'cart' && cart.length === 0) {
    instruction = uiTexts.guide.emptyCart;
    guideTarget = 'back-home';
  }

  /** Cada acción en la tienda cuenta como un paso. */
  const act = (next?: StoreStep) => {
    // Con un aviso abierto, primero hay que responderlo.
    if (activeMoment) return;
    stopSpeaking();
    stepsRef.current += 1;
    if (next) setStep(next);
  };

  const buildResult = (finished: boolean): StoreResult => ({
    completed: finished && cartHas(cart, targetProductId),
    helpUsed: helpRef.current,
    steps: stepsRef.current,
    answers,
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
          notice={
            notice
              ? {
                  icon: CHANNEL_INFO[notice.channel].icon,
                  text: `${CHANNEL_INFO[notice.channel].arrived}.`,
                  openLabel: CHANNEL_INFO[notice.channel].open,
                  onOpen: () => {
                    stopSpeaking();
                    setOpenedId(notice.id);
                  },
                }
              : null
          }
          onContinue={() => {
            stopSpeaking();
            onFinish(buildResult(true));
          }}
        />
      );
      break;
  }

  const items = countItems(cart);
  const current = stepNumber(shownStep);
  const stepLabel = `Paso ${current} de ${STEP_ORDER.length}`;

  return (
    <GuideContext.Provider value={guided && !activeMoment ? guideTarget : null}>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <PracticeStrip>
        <button type="button" className="btn strip__help" onClick={openHelp}>
          Ayuda
        </button>
      </PracticeStrip>
      <AddressBar domain={domain} />

      <header className="store-header">
        <p className="store-logo">
          <span className="store-logo__mark" aria-hidden="true">
            TE
          </span>
          Tienda Escuela
        </p>
        {/* En el carro y en la confirmación el botón no hace falta: no se muestra. */}
        {shownStep !== 'done' && shownStep !== 'cart' && (
          <button type="button" className="btn btn--secondary" onClick={() => act('cart')}>
            <span aria-hidden="true">🛒</span>
            <span>
              Carro ({items}
              <span className="sr-only">{items === 1 ? ' producto' : ' productos'}</span>)
            </span>
          </button>
        )}
      </header>

      <main id="contenido" tabIndex={-1}>
        <p className="task">
          <strong>Su tarea:</strong> {goal}
        </p>

        <div className="steps">
          <p className="steps__text">
            {stepLabel}: <strong>{STEP_NAMES[shownStep]}</strong>
          </p>
          <div className="steps__bar" aria-hidden="true">
            {STEP_ORDER.map((name, index) => (
              <span key={name} className={index < current ? 'steps__dot steps__dot--done' : 'steps__dot'} />
            ))}
          </div>
        </div>

        <div className="page">{view}</div>
      </main>

      {shownStep !== 'done' && (
        <footer className="store-footer">
          <button type="button" className="btn btn--secondary" onClick={() => setExitOpen(true)}>
            Salir de esta compra
          </button>
        </footer>
      )}

      {guided && (
        <GuideBox
          instruction={instruction}
          target={guideTarget}
          paused={Boolean(activeMoment) || helpOpen || exitOpen}
        />
      )}

      {activeMoment && (
        <MomentDialog
          key={activeMoment.id}
          moment={activeMoment}
          explain={explain}
          onAnswer={(answer) => handleAnswer(activeMoment, answer)}
          onClose={() => closeMoment(activeMoment)}
        />
      )}

      {helpOpen && (
        <HelpDialog step={shownStep} instruction={instruction} goal={goal} onClose={() => setHelpOpen(false)} />
      )}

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
          <p>{exitNote}</p>
        </ConfirmDialog>
      )}
    </GuideContext.Provider>
  );
}
