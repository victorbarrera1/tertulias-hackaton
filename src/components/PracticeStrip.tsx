import { useEffect, useRef, type ReactNode } from 'react';

/**
 * Franja fija de arriba. Siempre está a la vista y dice que todo es práctica.
 * Mide su propio alto y lo guarda en --strip-h, para que los diálogos y el
 * desplazamiento de la página no queden tapados por ella.
 */
export function PracticeStrip({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const apply = () => {
      document.documentElement.style.setProperty('--strip-h', `${element.offsetHeight}px`);
    };
    apply();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', apply);
      return () => window.removeEventListener('resize', apply);
    }
    const observer = new ResizeObserver(apply);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="strip" role="region" aria-label="Aviso de práctica" ref={ref}>
      <p className="strip__text">
        <span aria-hidden="true">🎓 </span>
        Tienda de práctica: nada aquí es real
      </p>
      {children}
    </div>
  );
}
