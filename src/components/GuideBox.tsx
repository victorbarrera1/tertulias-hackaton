import { useEffect, useRef } from 'react';
import { speakAll } from '../lib/speech.ts';
import { useAutoSpeak } from '../lib/useSpeech.ts';
import { ListenButton } from './ListenButton.tsx';

interface GuideBoxProps {
  /** Instrucción corta del paso actual. */
  instruction: string;
  /** Valor de data-guide del elemento donde hay que tocar. */
  target: string;
  /** Mientras hay un momento abierto, el guía no habla. */
  paused: boolean;
}

/**
 * El guía de la práctica: una caja fija abajo con una instrucción corta, que
 * también se lee en voz alta. «Escuchar» la lee. «Repetir» la lee otra vez y
 * muestra en la pantalla el elemento donde hay que tocar.
 */
export function GuideBox({ instruction, target, paused }: GuideBoxProps) {
  const ref = useRef<HTMLElement>(null);
  useAutoSpeak([instruction], 'guide', !paused);

  // Guarda el alto de la caja, para que el foco del teclado no quede tapado por ella.
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const root = document.documentElement;
    const apply = () => {
      const fixed = window.getComputedStyle(element).position === 'sticky';
      root.style.setProperty('--guide-h', fixed ? `${element.offsetHeight}px` : '0px');
    };
    apply();
    window.addEventListener('resize', apply);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(apply);
    observer?.observe(element);
    return () => {
      window.removeEventListener('resize', apply);
      observer?.disconnect();
      root.style.removeProperty('--guide-h');
    };
  }, []);

  // Al llegar a un paso, el elemento resaltado queda a la vista, sobre la caja del guía.
  // El desplazamiento es el mínimo necesario y sin animación.
  // Se espera un cuadro, para que la vista nueva ya esté arriba y con sus medidas listas.
  useEffect(() => {
    if (paused) return;
    const frame = window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`[data-guide="${target}"]`)?.scrollIntoView({ block: 'nearest' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [target, instruction, paused]);

  const repeat = () => {
    const element = document.querySelector<HTMLElement>(`[data-guide="${target}"]`);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    element?.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    void speakAll([instruction], 'guide');
  };

  return (
    <section className="guide" aria-label="Guía paso a paso" ref={ref}>
      <div className="guide__inner">
        {/* La palabra «Guía» va en la misma línea que la instrucción: la caja ocupa menos pantalla. */}
        <p className="guide__text" aria-live="polite">
          <span className="guide__label">
            <span aria-hidden="true">🧭 </span>
            Guía:
          </span>{' '}
          {instruction}
        </p>
        <div className="guide__buttons">
          <ListenButton id="guide" texts={[instruction]} stopLabel="Detener" className="btn btn--on-dark" />
          <button type="button" className="btn btn--on-dark" onClick={repeat}>
            <span aria-hidden="true">↻</span>
            Repetir
          </button>
        </div>
      </div>
    </section>
  );
}
