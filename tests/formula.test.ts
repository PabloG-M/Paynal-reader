import { describe, expect, it } from 'vitest';
import { findFormulas, replaceFormulas } from '../src/core/formula.ts';

/** Atajo: solo [raw, tex, display] de cada fórmula encontrada. */
const found = (text: string) => findFormulas(text).map((f) => [f.raw, f.tex, f.display]);

describe('findFormulas', () => {
  it('reconoce los cuatro delimitadores', () => {
    expect(found('a $x^2$ b')).toEqual([['$x^2$', 'x^2', false]]);
    expect(found('a \\(x^2\\) b')).toEqual([['\\(x^2\\)', 'x^2', false]]);
    expect(found('a $$x^2$$ b')).toEqual([['$$x^2$$', 'x^2', true]]);
    expect(found('a \\[x^2\\] b')).toEqual([['\\[x^2\\]', 'x^2', true]]);
  });

  it('da la posición exacta de cada fórmula', () => {
    const [formula] = findFormulas('Sea $x$ real');
    expect(formula).toMatchObject({ start: 4, end: 7 });
  });

  it('las fórmulas de bloque pueden ocupar varias líneas', () => {
    expect(found('antes\n$$\n\\sum_i x_i\n$$\ndespués')).toEqual([
      ['$$\n\\sum_i x_i\n$$', '\\sum_i x_i', true],
    ]);
    expect(found('\\[\na + b\n\\]')).toEqual([['\\[\na + b\n\\]', 'a + b', true]]);
  });

  it('las fórmulas $…$ no cruzan líneas', () => {
    expect(found('$a\nb$')).toEqual([]);
  });

  it('admite espacios dentro de la fórmula', () => {
    expect(found('$a + b = c$')).toEqual([['$a + b = c$', 'a + b = c', false]]);
  });

  it('encuentra varias fórmulas en orden', () => {
    expect(found('$a$ y \\(b\\) y $$c$$').map(([raw]) => raw)).toEqual(['$a$', '\\(b\\)', '$$c$$']);
  });

  it('no lee $$x$$ como dos fórmulas $…$', () => {
    expect(found('$$x$$')).toEqual([['$$x$$', 'x', true]]);
  });

  it('no confunde importes en dólares con fórmulas', () => {
    expect(found('Cuesta $5 y $10')).toEqual([]);
    expect(found('de $ 5 a $ 10')).toEqual([]);
  });

  it('no abre fórmula con un dólar escapado', () => {
    expect(found('Precio \\$5 o \\$10')).toEqual([]);
    expect(found('\\$x$ no')).toEqual([]);
  });

  it('deja como texto los delimitadores sin cerrar', () => {
    expect(found('solo $x')).toEqual([]);
    expect(found('solo $$x')).toEqual([]);
    expect(found('solo \\(x')).toEqual([]);
  });

  it('no encuentra nada en un texto sin fórmulas', () => {
    expect(found('Hola, mundo.')).toEqual([]);
    expect(found('')).toEqual([]);
  });
});

describe('replaceFormulas', () => {
  it('sustituye cada fórmula y deja el resto igual', () => {
    expect(replaceFormulas('a $x$ b \\[y\\] c', (f) => `[${f.tex}]`)).toBe('a [x] b [y] c');
  });

  it('sin fórmulas devuelve el texto tal cual', () => {
    expect(replaceFormulas('sin nada', () => 'X')).toBe('sin nada');
  });
});
