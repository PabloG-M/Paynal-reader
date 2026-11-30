import { describe, expect, it } from 'vitest';
import { tokenize } from '../src/core/tokenizer.ts';

/** Atajo: solo los textos de los tokens. */
const words = (text: string): string[] => tokenize(text).map((token) => token.text);

describe('tokenize', () => {
  describe('separación en palabras', () => {
    it('devuelve una lista vacía para un texto vacío o solo con espacios', () => {
      expect(tokenize('')).toEqual([]);
      expect(tokenize('   \n\t  \n ')).toEqual([]);
    });

    it('separa por espacios', () => {
      expect(words('hola que tal')).toEqual(['hola', 'que', 'tal']);
    });

    it('trata como separador cualquier espacio en blanco', () => {
      expect(words('uno\tdos\ntres cuatro   cinco')).toEqual([
        'uno',
        'dos',
        'tres',
        'cuatro',
        'cinco',
      ]);
    });

    it('ignora espacios al principio y al final', () => {
      expect(words('  hola  ')).toEqual(['hola']);
    });

    it('mantiene juntas las palabras con guion', () => {
      expect(words('un curso teórico-práctico')).toEqual(['un', 'curso', 'teórico-práctico']);
    });

    it('normaliza los acentos compuestos a su forma precompuesta (NFC)', () => {
      // "café" escrito como "e" + acento combinado
      expect(words('café')).toEqual(['café']);
    });
  });

  describe('puntuación', () => {
    it('deja la puntuación pegada a su palabra', () => {
      expect(words('Hola, ¿qué tal? Bien.')).toEqual(['Hola,', '¿qué', 'tal?', 'Bien.']);
    });

    it('pega los signos de cierre sueltos a la palabra anterior sin espacio', () => {
      expect(words('hola , adiós .')).toEqual(['hola,', 'adiós.']);
    });

    it('pega los signos de apertura sueltos a la palabra siguiente sin espacio', () => {
      expect(words('dijo ¿ qué ?')).toEqual(['dijo', '¿qué?']);
      expect(words('« hola »')).toEqual(['«hola»']);
    });

    it('pega otros signos sueltos a la palabra anterior con espacio', () => {
      expect(words('esto — aquello')).toEqual(['esto —', 'aquello']);
    });

    it('al inicio de párrafo pega los signos sueltos a la palabra siguiente', () => {
      expect(words('— Hola, dijo.')).toEqual(['— Hola,', 'dijo.']);
    });

    it('conserva un párrafo que solo tiene signos', () => {
      expect(words('fin.\n\n***\n\nOtro')).toEqual(['fin.', '***', 'Otro']);
    });
  });

  describe('fin de frase', () => {
    const sentenceEnds = (text: string): boolean[] =>
      tokenize(text).map((token) => token.sentenceEnd);

    it('marca las palabras que acaban en . ! ? …', () => {
      expect(sentenceEnds('Uno. Dos! Tres? Cuatro… cinco')).toEqual([
        true,
        true,
        true,
        true,
        false,
      ]);
    });

    it('marca puntos suspensivos escritos con tres puntos', () => {
      expect(sentenceEnds('Bueno... vale')).toEqual([true, false]);
    });

    it('admite comillas o paréntesis de cierre detrás del signo', () => {
      expect(sentenceEnds('«Vale.» (Hecho.) "Sí!" otra')).toEqual([true, true, true, false]);
    });

    it('no marca comas, dos puntos ni números decimales', () => {
      expect(sentenceEnds('uno, dos: 3.14 cuatro;')).toEqual([false, false, false, false]);
    });

    it('limitación conocida: las abreviaturas cuentan como fin de frase', () => {
      expect(sentenceEnds('el Sr. García')).toEqual([false, true, false]);
    });
  });

  describe('fin de párrafo', () => {
    const paragraphEnds = (text: string): boolean[] =>
      tokenize(text).map((token) => token.paragraphEnd);

    it('marca la última palabra del texto', () => {
      expect(paragraphEnds('una frase corta')).toEqual([false, false, true]);
    });

    it('separa párrafos por líneas en blanco', () => {
      expect(paragraphEnds('uno dos\n\ntres')).toEqual([false, true, true]);
    });

    it('acepta líneas en blanco con espacios y saltos de línea de Windows', () => {
      expect(paragraphEnds('uno\r\n  \r\ndos\n\n\n\ntres')).toEqual([true, true, true]);
    });

    it('un salto de línea simple no separa párrafos', () => {
      expect(paragraphEnds('uno\ndos')).toEqual([false, true]);
    });
  });
});
