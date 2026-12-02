// Contenido de la app. Los mismos archivos JSON los leen los scripts de Node.
import type { Answer, GuideHint, Moment, Product, StoreStep, Task, Verdict } from '../types.ts';
import guideJson from './guide.json';
import momentsJson from './moments.json';
import productsJson from './products.json';
import tasksJson from './tasks.json';
import uiTextsJson from './ui-texts.json';

/** Clave del texto que se dice después de cada respuesta. */
export type FeedbackKey = `${Verdict}_${Answer}`;

/** Textos que se leen en voz alta fuera de los momentos. */
export interface UiTexts {
  consent: { welcome: string; what: string; practice: string; data: string };
  taskIntros: Record<string, string>;
  feedback: Record<FeedbackKey, string>;
  guide: { noTarget: string; wrongProduct: string; emptyCart: string; openNotice: string };
  progress: { empty: string; partial: string; done: string };
}

export const products = productsJson as Product[];
export const guide = guideJson as GuideHint[];
export const tasks = tasksJson as Task[];
export const moments = momentsJson as Moment[];
export const uiTexts = uiTextsJson as UiTexts;

export function findProduct(id: string | null): Product | undefined {
  return id === null ? undefined : products.find((product) => product.id === id);
}

export function guideHintFor(step: StoreStep): GuideHint | undefined {
  return guide.find((hint) => hint.step === step);
}

export function findMoment(id: string): Moment | undefined {
  return moments.find((moment) => moment.id === id);
}

/** Momentos de una tarea, en el orden en que están escritos. */
export function momentsOf(task: Task): Moment[] {
  return task.momentIds
    .map((id) => findMoment(id))
    .filter((moment): moment is Moment => moment !== undefined);
}

/** Categorías en el orden en que aparecen en products.json. */
export const categories: string[] = [...new Set(products.map((product) => product.category))];
