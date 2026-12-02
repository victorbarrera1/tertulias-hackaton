import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

interface DialogProps {
  /** id del título del diálogo. */
  labelledBy: string;
  className?: string;
  /** Si se entrega, la tecla Escape cierra el diálogo. Los momentos no la usan: piden una respuesta. */
  onEscape?: () => void;
  /** Cuando este valor cambia, el contenido cambió: el foco y la vista vuelven arriba del diálogo. */
  resetKey?: string;
  children: ReactNode;
}

/**
 * Diálogo modal accesible: role="dialog", aria-modal, el foco entra al abrir,
 * no sale mientras está abierto y vuelve a su lugar al cerrar.
 * El resto de la página queda inerte. La franja de práctica sigue a la vista.
 */
export function Dialog({ labelledBy, className, onEscape, resetKey, children }: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const lastResetKey = useRef(resetKey);

  useEffect(() => {
    if (lastResetKey.current === resetKey) return;
    lastResetKey.current = resetKey;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel;
    first?.focus({ preventScroll: true });
    panel?.parentElement?.scrollTo(0, 0);
  }, [resetKey]);

  useEffect(() => {
    const root = document.getElementById('root');
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;

    root?.setAttribute('inert', '');
    root?.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel;
    first?.focus({ preventScroll: true });
    panel?.parentElement?.scrollTo(0, 0);

    return () => {
      root?.removeAttribute('inert');
      root?.removeAttribute('aria-hidden');
      document.body.style.overflow = previousOverflow;
      if (previous && previous.isConnected && previous !== document.body) {
        previous.focus({ preventScroll: true });
      } else {
        // El elemento que abrió el diálogo ya no existe: el foco va al botón que
        // sigue en la página o, si no hay, al título de la vista.
        const fallback =
          document.querySelector<HTMLElement>('[data-focus-fallback]') ??
          document.querySelector<HTMLElement>('[data-view-title]');
        fallback?.focus({ preventScroll: true });
      }
    };
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && onEscape) {
      event.stopPropagation();
      onEscape();
      return;
    }
    if (event.key !== 'Tab') return;

    const panel = panelRef.current;
    if (!panel) return;
    const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (element) => element.getClientRects().length > 0,
    );
    if (items.length === 0) {
      event.preventDefault();
      panel.focus();
      return;
    }
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const insideList = active instanceof HTMLElement && items.includes(active);

    if (event.shiftKey && (active === first || !insideList)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return createPortal(
    <div className="dialog-backdrop">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={className ? `dialog ${className}` : 'dialog'}
        onKeyDown={handleKeyDown}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
