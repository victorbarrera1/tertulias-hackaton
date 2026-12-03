import { Component, type ReactNode } from 'react';
import { uiTexts } from '../data/index.ts';

interface VoiceBoundaryProps {
  onClose: () => void;
  children: ReactNode;
}

/**
 * Si la asistente de voz no carga o falla (sin internet, navegador antiguo),
 * la página sigue funcionando por escrito y lo dice con claridad.
 */
export class VoiceBoundary extends Component<VoiceBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="card assistant" aria-labelledby="javiera-error">
        <h2 id="javiera-error">Javiera no está disponible</h2>
        <p className="mic-state mic-state--off" role="status">
          <span aria-hidden="true">🔇</span>
          Micrófono apagado.
        </p>
        <p>{uiTexts.voice.failed}</p>
        <button type="button" className="btn btn--secondary btn--wide" onClick={this.props.onClose}>
          Cerrar
        </button>
      </section>
    );
  }
}
