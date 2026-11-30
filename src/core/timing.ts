// Tiempos de lectura: cuánto se muestra cada palabra según la velocidad,
// la puntuación y la longitud. Lógica pura, sin DOM.

import type { Token } from './tokenizer.ts';

/** Velocidad por defecto hasta que se pueda ajustar (tarea 1.6). */
export const DEFAULT_WPM = 300;

/**
 * Pausas extra, como fracción de la duración base de una palabra
 * (0,5 = la palabra dura un 50 % más).
 */
export interface PauseSettings {
  /** Palabra que acaba en `,` `;` `:` o en un guion. */
  clause: number;
  /** Fin de frase: `.` `!` `?` `…`. */
  sentence: number;
  /** Última palabra de un párrafo. */
  paragraph: number;
  /** Las palabras con más letras que esto se muestran más tiempo. */
  longWordLetters: number;
  /** Extra por cada letra por encima de `longWordLetters`. */
  perExtraLetter: number;
  /** Extra máximo por longitud. */
  maxLongWord: number;
}

export const DEFAULT_PAUSES: Readonly<PauseSettings> = {
  clause: 0.5,
  sentence: 1,
  paragraph: 2,
  longWordLetters: 8,
  perExtraLetter: 0.1,
  maxLongWord: 1,
};

/** Coma, punto y coma, dos puntos o guion al final, con posibles cierres de comillas o paréntesis detrás. */
const CLAUSE_END = /[,;:\-–—][)\]}"'»”’]*$/u;
const LETTER_OR_DIGIT = /[\p{L}\p{N}]/gu;

/** Milisegundos que se muestra una palabra normal a `wpm` palabras por minuto. */
export function wordDurationMs(wpm: number): number {
  if (!Number.isFinite(wpm) || wpm <= 0) {
    throw new RangeError(`WPM must be a positive number, got ${wpm}`);
  }
  return 60_000 / wpm;
}

/** Milisegundos que se muestra un token concreto, con sus pausas extra. */
export function tokenDurationMs(
  token: Token,
  wpm: number,
  pauses: Readonly<PauseSettings> = DEFAULT_PAUSES,
): number {
  return wordDurationMs(wpm) * (1 + punctuationExtra(token, pauses) + lengthExtra(token.text, pauses));
}

/** De las pausas por puntuación que correspondan, solo se aplica la mayor. */
function punctuationExtra(token: Token, pauses: Readonly<PauseSettings>): number {
  return Math.max(
    0,
    token.paragraphEnd ? pauses.paragraph : 0,
    token.sentenceEnd ? pauses.sentence : 0,
    CLAUSE_END.test(token.text) ? pauses.clause : 0,
  );
}

function lengthExtra(text: string, pauses: Readonly<PauseSettings>): number {
  const letters = text.match(LETTER_OR_DIGIT)?.length ?? 0;
  const extraLetters = Math.max(0, letters - pauses.longWordLetters);
  return Math.min(extraLetters * pauses.perExtraLetter, pauses.maxLongWord);
}
