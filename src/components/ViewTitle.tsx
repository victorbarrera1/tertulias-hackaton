import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Título principal de cada pantalla. Al aparecer recibe el foco y la página
 * vuelve arriba, para que quien usa teclado o lector de pantalla sepa dónde está.
 */
export function ViewTitle({ docTitle, children }: { docTitle: string; children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.title = `${docTitle} · Tienda Escuela`;
    window.scrollTo(0, 0);
    ref.current?.focus({ preventScroll: true });
  }, [docTitle]);

  return (
    <h1 ref={ref} tabIndex={-1} data-view-title>
      {children}
    </h1>
  );
}
