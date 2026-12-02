import { describe, expect, it } from 'vitest';
import {
  jumpWords,
  nextSentence,
  previousSentence,
  sentenceStart,
} from '../src/core/navigation.ts';
import { tokenize } from '../src/core/tokenizer.ts';

// Índices:          0    1   2      3    4     5      6    7     8
const tokens = tokenize('Uno dos tres. Cuatro cinco! Seis\n\nSiete ocho nueve');
// Frases: [0–2] [3–4] [5] (fin de párrafo) [6–8]

describe('sentenceStart', () => {
  it('devuelve el principio de la frase que contiene la palabra', () => {
    expect([0, 1, 2].map((i) => sentenceStart(tokens, i))).toEqual([0, 0, 0]);
    expect([3, 4].map((i) => sentenceStart(tokens, i))).toEqual([3, 3]);
    expect(sentenceStart(tokens, 5)).toBe(5);
    expect([6, 7, 8].map((i) => sentenceStart(tokens, i))).toEqual([6, 6, 6]);
  });
});

describe('previousSentence', () => {
  it('a mitad de frase vuelve a su principio', () => {
    expect(previousSentence(tokens, 2)).toBe(0);
    expect(previousSentence(tokens, 4)).toBe(3);
    expect(previousSentence(tokens, 8)).toBe(6);
  });

  it('al principio de una frase va a la anterior', () => {
    expect(previousSentence(tokens, 3)).toBe(0);
    expect(previousSentence(tokens, 5)).toBe(3);
    expect(previousSentence(tokens, 6)).toBe(5);
  });

  it('en la primera palabra se queda ahí', () => {
    expect(previousSentence(tokens, 0)).toBe(0);
  });
});

describe('nextSentence', () => {
  it('va al principio de la frase siguiente', () => {
    expect(nextSentence(tokens, 0)).toBe(3);
    expect(nextSentence(tokens, 2)).toBe(3);
    expect(nextSentence(tokens, 3)).toBe(5);
    expect(nextSentence(tokens, 5)).toBe(6);
  });

  it('en la última frase va a la última palabra', () => {
    expect(nextSentence(tokens, 6)).toBe(8);
    expect(nextSentence(tokens, 8)).toBe(8);
  });
});

describe('jumpWords', () => {
  it('avanza y retrocede sin salirse del texto', () => {
    expect(jumpWords(tokens, 2, 3)).toBe(5);
    expect(jumpWords(tokens, 5, -3)).toBe(2);
    expect(jumpWords(tokens, 2, -10)).toBe(0);
    expect(jumpWords(tokens, 2, 10)).toBe(8);
  });
});

describe('textos sin puntuación o vacíos', () => {
  const plain = tokenize('una sola frase sin punto');

  it('todo el texto es una frase', () => {
    expect(previousSentence(plain, 3)).toBe(0);
    expect(nextSentence(plain, 1)).toBe(4);
  });

  it('con un texto vacío todo devuelve 0', () => {
    expect(sentenceStart([], 3)).toBe(0);
    expect(previousSentence([], 3)).toBe(0);
    expect(nextSentence([], 3)).toBe(0);
    expect(jumpWords([], 3, 10)).toBe(0);
  });

  it('ajusta índices fuera de rango', () => {
    expect(previousSentence(tokens, 99)).toBe(6);
    expect(nextSentence(tokens, -5)).toBe(3);
  });
});
