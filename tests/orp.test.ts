import { describe, expect, it } from 'vitest';
import { orpOffset, splitAtOrp } from '../src/core/orp.ts';

/** Atajo: la palabra con la letra ORP entre corchetes, p. ej. `h[o]la`. */
const mark = (word: string): string => {
  const { before, pivot, after } = splitAtOrp(word);
  return `${before}[${pivot}]${after}`;
};

describe('orpOffset', () => {
  it('elige la letra según la longitud de la palabra', () => {
    expect(orpOffset(1)).toBe(0);
    expect([2, 3, 4, 5].map(orpOffset)).toEqual([1, 1, 1, 1]);
    expect([6, 7, 8, 9].map(orpOffset)).toEqual([2, 2, 2, 2]);
    expect([10, 11, 12, 13].map(orpOffset)).toEqual([3, 3, 3, 3]);
    expect([14, 20, 40].map(orpOffset)).toEqual([4, 4, 4]);
  });

  it('no falla con longitudes 0 o negativas', () => {
    expect(orpOffset(0)).toBe(0);
    expect(orpOffset(-1)).toBe(0);
  });
});

describe('splitAtOrp', () => {
  it('resalta la letra que toca en cada tramo de longitud', () => {
    expect(mark('y')).toBe('[y]');
    expect(mark('hola')).toBe('h[o]la');
    expect(mark('lectura')).toBe('le[c]tura');
    expect(mark('distancia')).toBe('di[s]tancia');
    expect(mark('pensamiento')).toBe('pen[s]amiento');
    expect(mark('anticonstitucionalmente')).toBe('anti[c]onstitucionalmente');
  });

  it('no cuenta la puntuación del final', () => {
    expect(mark('hola,')).toBe('h[o]la,');
    expect(mark('fin.»')).toBe('f[i]n.»');
  });

  it('no cuenta la puntuación del principio', () => {
    expect(mark('¿qué?')).toBe('¿q[u]é?');
    expect(mark('«Vale.»')).toBe('«V[a]le.»');
    expect(mark('— Hola,')).toBe('— H[o]la,');
  });

  it('cuenta las letras con acento y los números', () => {
    expect(mark('él')).toBe('é[l]');
    expect(mark('2024')).toBe('2[0]24');
  });

  it('una palabra con guion cuenta de la primera a la última letra', () => {
    expect(mark('teórico-práctico')).toBe('teór[i]co-práctico');
  });

  it('una palabra sin letras usa todos sus caracteres', () => {
    expect(mark('***')).toBe('*[*]*');
    expect(mark('—')).toBe('[—]');
  });

  it('no parte los emojis por la mitad', () => {
    expect(mark('🙂🙂🙂')).toBe('🙂[🙂]🙂');
  });

  it('una palabra vacía devuelve tres trozos vacíos', () => {
    expect(splitAtOrp('')).toEqual({ before: '', pivot: '', after: '' });
  });
});
