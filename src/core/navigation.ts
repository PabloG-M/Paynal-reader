// Navegación por el texto: saltar por frases o por palabras. Lógica pura, sin DOM.

import type { Token } from './tokenizer.ts';

/** Palabras que se avanza o retrocede en cada salto por palabras. */
export const WORD_JUMP = 10;

/** Una frase acaba en una palabra con fin de frase o de párrafo. */
const endsSentence = (token: Token | undefined): boolean =>
  token !== undefined && (token.sentenceEnd || token.paragraphEnd);

const clampIndex = (tokens: readonly Token[], index: number): number =>
  Math.min(Math.max(Math.trunc(index), 0), Math.max(tokens.length - 1, 0));

/** Índice de la primera palabra de la frase que contiene `index`. */
export function sentenceStart(tokens: readonly Token[], index: number): number {
  let i = clampIndex(tokens, index);
  while (i > 0 && !endsSentence(tokens[i - 1])) i -= 1;
  return i;
}

/**
 * Como el botón "anterior" de un reproductor de música: si ya se ha leído alguna
 * palabra de la frase, vuelve a su principio; si está justo al principio, va a la anterior.
 */
export function previousSentence(tokens: readonly Token[], index: number): number {
  const current = clampIndex(tokens, index);
  const start = sentenceStart(tokens, current);
  if (start < current || start === 0) return start;
  return sentenceStart(tokens, start - 1);
}

/** Principio de la frase siguiente; si ya está en la última, su última palabra. */
export function nextSentence(tokens: readonly Token[], index: number): number {
  let i = clampIndex(tokens, index);
  while (i < tokens.length - 1 && !endsSentence(tokens[i])) i += 1;
  return clampIndex(tokens, i + 1);
}

/** Avanza (`delta` > 0) o retrocede palabras sin salirse del texto. */
export function jumpWords(tokens: readonly Token[], index: number, delta: number): number {
  return clampIndex(tokens, index + delta);
}
