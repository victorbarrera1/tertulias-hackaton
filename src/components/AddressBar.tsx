import type { ReactNode } from 'react';

interface AddressBarProps {
  /** Dominio que se muestra. Es texto: nunca es un enlace. */
  domain: string;
  /** Versión del dominio con una señal marcada, para la explicación de un momento. */
  marked?: ReactNode;
  /** Dentro de un diálogo no hace falta anunciar los cambios. */
  announce?: boolean;
}

/**
 * Barra de dirección simulada. Enseña a mirar la dirección de la página.
 * Se ve igual para la tienda de práctica y para una tienda copia: solo cambia el texto.
 */
export function AddressBar({ domain, marked, announce = true }: AddressBarProps) {
  return (
    <div className="address" role="group" aria-label="Barra de dirección simulada">
      <span className="address__label">Dirección:</span>
      <span className="address__domain" aria-live={announce ? 'polite' : undefined}>
        {marked ?? domain}
      </span>
    </div>
  );
}
