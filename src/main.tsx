import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// La fuente va incluida en la página: se ve igual en todos los celulares y no se pide a ningún servidor externo.
import '@fontsource-variable/inter';
import './styles.css';
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
