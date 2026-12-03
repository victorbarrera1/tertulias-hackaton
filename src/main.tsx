import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Atkinson Hyperlegible Next: letra del Braille Institute pensada para baja visión (OFL). Va incluida
// en la página: se ve igual en todos los celulares y no se pide a ningún servidor externo.
import '@fontsource-variable/atkinson-hyperlegible-next';
import './styles.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
