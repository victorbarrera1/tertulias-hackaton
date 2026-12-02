import type { ReactNode } from 'react';
import { Dialog } from './Dialog.tsx';

interface ConfirmDialogProps {
  title: string;
  /** Botón que mantiene todo como está. Va primero y es el principal. */
  stayLabel: string;
  /** Botón que confirma la acción. */
  goLabel: string;
  onStay: () => void;
  onGo: () => void;
  children: ReactNode;
}

/** Pregunta de confirmación con dos botones grandes. Escape equivale a quedarse. */
export function ConfirmDialog({ title, stayLabel, goLabel, onStay, onGo, children }: ConfirmDialogProps) {
  return (
    <Dialog labelledBy="confirmar-titulo" onEscape={onStay}>
      <h2 id="confirmar-titulo" tabIndex={-1} data-autofocus>
        {title}
      </h2>
      {children}
      <div className="btn-stack">
        <button type="button" className="btn btn--wide" onClick={onStay}>
          {stayLabel}
        </button>
        <button type="button" className="btn btn--secondary btn--wide" onClick={onGo}>
          {goLabel}
        </button>
      </div>
    </Dialog>
  );
}
