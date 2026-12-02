import type { Moment } from '../types.ts';

/** Trozo de texto. Si `signal` no es null, es una señal: el índice dentro de moment.signals. */
export interface Segment {
  text: string;
  signal: number | null;
}

/**
 * Parte un texto en trozos y marca la primera aparición de cada cita.
 * Si dos citas se pisan, se marca solo la que empieza primero.
 */
export function markSignals(text: string, quotes: string[]): Segment[] {
  const ranges: { start: number; end: number; signal: number }[] = [];
  quotes.forEach((quote, signal) => {
    if (quote.length === 0) return;
    const start = text.indexOf(quote);
    if (start >= 0) ranges.push({ start, end: start + quote.length, signal });
  });
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);

  const segments: Segment[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) continue;
    if (range.start > cursor) segments.push({ text: text.slice(cursor, range.start), signal: null });
    segments.push({ text: text.slice(range.start, range.end), signal: range.signal });
    cursor = range.end;
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), signal: null });
  return segments;
}

/** Separa los trozos en párrafos, usando los saltos de línea del texto. */
export function toParagraphs(segments: Segment[]): Segment[][] {
  const paragraphs: Segment[][] = [[]];
  for (const segment of segments) {
    segment.text.split('\n').forEach((part, index) => {
      if (index > 0) paragraphs.push([]);
      if (part.length > 0) paragraphs[paragraphs.length - 1].push({ text: part, signal: segment.signal });
    });
  }
  return paragraphs.filter((paragraph) => paragraph.length > 0);
}

/** Dónde aparece una cita: en el texto del momento, en el dominio falso o en ninguna parte. */
export function quoteLocation(
  moment: Pick<Moment, 'body' | 'fakeDomain'>,
  quote: string,
): 'body' | 'domain' | 'missing' {
  if (quote.length === 0) return 'missing';
  if (moment.body.includes(quote)) return 'body';
  if (moment.fakeDomain?.includes(quote)) return 'domain';
  return 'missing';
}

/** Índices de las señales que se pueden marcar en un texto sin pisarse con otra. */
export function markedSignals(text: string, quotes: string[]): number[] {
  return markSignals(text, quotes)
    .map((segment) => segment.signal)
    .filter((signal): signal is number => signal !== null);
}
