import { useEffect, useRef, type ReactNode } from 'react';
import { APP_NAME } from '../data/index.ts';

/**
 * Título principal de cada pantalla. Al aparecer recibe el foco y la página
 * vuelve arriba, para que quien usa teclado o lector de pantalla sepa dónde está.
 */
export function ViewTitle({ docTitle, className, children }: { docTitle: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = `${docTitle} · ${APP_NAME}`;
    window.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, [docTitle]);

  return (
    <h1 ref={ref} tabIndex={-1} data-view-title className={className}>
      {children}
    </h1>
  );
}
