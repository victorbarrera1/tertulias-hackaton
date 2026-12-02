import { createContext } from 'react';

/** Valor de data-guide del elemento que el guía resalta ahora, o null si no hay guía. */
export const GuideContext = createContext<string | null>(null);
