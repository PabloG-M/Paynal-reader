// ORP (Optimal Recognition Point): la letra en la que se fija el ojo para reconocer una palabra.
// Si esa letra cae siempre en el mismo punto de la pantalla, la vista no tiene que moverse.
// Lógica pura, sin DOM.

export interface OrpParts {
  /** Texto antes de la letra ORP. */
  before: string;
  /** La letra ORP. */
  pivot: string;
  /** Texto después de la letra ORP. */
  after: string;
}

const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

/**
 * Posición de la letra ORP (empezando en 0) dentro de una palabra de `letterCount` letras.
 * Queda un poco a la izquierda del centro, que es donde el ojo reconoce antes la palabra.
 */
export function orpOffset(letterCount: number): number {
  if (letterCount <= 1) return 0;
  if (letterCount <= 5) return 1;
  if (letterCount <= 9) return 2;
  if (letterCount <= 13) return 3;
  return 4;
}

/**
 * Parte una palabra en lo que va antes de la letra ORP, la letra y lo que va después.
 * La puntuación del principio y del final no cuenta para elegir la letra
 * (en `¿qué?` se resalta la `u`). Una palabra sin letras (`***`) usa todos sus caracteres.
 */
export function splitAtOrp(word: string): OrpParts {
  // Array.from separa por caracteres reales (no por unidades UTF-16), para no partir emojis.
  const chars = Array.from(word);
  if (chars.length === 0) return { before: '', pivot: '', after: '' };

  const { start, end } = letterSpan(chars);
  const pivotIndex = start + orpOffset(end - start + 1);

  return {
    before: chars.slice(0, pivotIndex).join(''),
    pivot: chars[pivotIndex] ?? '',
    after: chars.slice(pivotIndex + 1).join(''),
  };
}

/** Primer y último carácter que es letra o número; si no hay ninguno, toda la palabra. */
function letterSpan(chars: string[]): { start: number; end: number } {
  const isLetter = (c: string) => LETTER_OR_DIGIT.test(c);
  const start = chars.findIndex(isLetter);
  if (start === -1) return { start: 0, end: chars.length - 1 };

  let end = chars.length - 1;
  while (end > start && !isLetter(chars[end] ?? '')) end -= 1;
  return { start, end };
}
