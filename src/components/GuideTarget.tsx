import { useContext, type ReactNode } from 'react';
import { GuideContext } from '../lib/guideContext.ts';

/**
 * Envuelve un elemento que el guía puede resaltar. Siempre lleva data-guide.
 * Cuando el guía lo señala, se ve un borde grueso, una flecha y el texto
 * «Toque aquí»: el color nunca es la única señal.
 */
export function GuideTarget({ id, children }: { id: string; children: ReactNode }) {
  const active = useContext(GuideContext) === id;
  return (
    <div className={active ? 'guide-target guide-target--active' : 'guide-target'} data-guide={id}>
      {active && (
        <p className="guide-flag">
          <span className="guide-flag__arrow" aria-hidden="true">
            👇
          </span>{' '}
          Toque aquí
        </p>
      )}
      {children}
    </div>
  );
}
