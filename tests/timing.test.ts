import { describe, expect, it } from 'vitest';
import {
  clampWpm,
  formatRemaining,
  formulaWords,
  remainingMs,
  DEFAULT_PAUSES,
  DEFAULT_WPM,
  MAX_WPM,
  MIN_WPM,
  tokenDurationMs,
  wordDurationMs,
} from '../src/core/timing.ts';
import type { Token } from '../src/core/tokenizer.ts';

/** Crea un token; por defecto no cierra frase ni párrafo. */
const token = (text: string, flags: Partial<Omit<Token, 'text'>> = {}): Token => ({
  text,
  sentenceEnd: false,
  paragraphEnd: false,
  ...flags,
});

/** Duración a 300 WPM (200 ms de base) con las pausas por defecto. */
const ms = (t: Token): number => tokenDurationMs(t, 300);

describe('wordDurationMs', () => {
  it('reparte un minuto entre las palabras', () => {
    expect(wordDurationMs(300)).toBe(200);
    expect(wordDurationMs(60)).toBe(1000);
    expect(wordDurationMs(1000)).toBe(60);
  });

  it('rechaza velocidades no positivas o no finitas', () => {
    expect(() => wordDurationMs(0)).toThrow(RangeError);
    expect(() => wordDurationMs(-100)).toThrow(RangeError);
    expect(() => wordDurationMs(Number.NaN)).toThrow(RangeError);
    expect(() => wordDurationMs(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe('clampWpm', () => {
  it('deja igual una velocidad válida', () => {
    expect(clampWpm(300)).toBe(300);
    expect(clampWpm(MIN_WPM)).toBe(MIN_WPM);
    expect(clampWpm(MAX_WPM)).toBe(MAX_WPM);
  });

  it('redondea al paso de 25 más cercano', () => {
    expect(clampWpm(312)).toBe(300);
    expect(clampWpm(313)).toBe(325);
    expect(clampWpm(437.5)).toBe(450);
  });

  it('ajusta al rango 100–1000', () => {
    expect(clampWpm(50)).toBe(MIN_WPM);
    expect(clampWpm(-200)).toBe(MIN_WPM);
    expect(clampWpm(5000)).toBe(MAX_WPM);
    expect(clampWpm(Number.POSITIVE_INFINITY)).toBe(MAX_WPM);
    expect(clampWpm(Number.NEGATIVE_INFINITY)).toBe(MIN_WPM);
  });

  it('un valor que no es un número vuelve a la velocidad inicial', () => {
    expect(clampWpm(Number.NaN)).toBe(DEFAULT_WPM);
  });

  it('siempre devuelve una velocidad que wordDurationMs acepta', () => {
    for (const wpm of [-1, 0, 1, 99, 1001, Number.NaN]) {
      expect(() => wordDurationMs(clampWpm(wpm))).not.toThrow();
    }
  });
});

describe('tokenDurationMs', () => {
  it('una palabra normal dura la base', () => {
    expect(ms(token('hola'))).toBe(200);
  });

  it('coma, punto y coma, dos puntos o guion: +50 %', () => {
    expect(ms(token('hola,'))).toBe(300);
    expect(ms(token('esto;'))).toBe(300);
    expect(ms(token('dijo:'))).toBe(300);
    expect(ms(token('esto —'))).toBe(300);
  });

  it('fin de frase: el doble', () => {
    expect(ms(token('fin.', { sentenceEnd: true }))).toBe(400);
  });

  it('fin de párrafo: el triple', () => {
    expect(ms(token('fin', { paragraphEnd: true }))).toBe(600);
  });

  it('de las pausas por puntuación solo se aplica la mayor', () => {
    expect(ms(token('fin.', { sentenceEnd: true, paragraphEnd: true }))).toBe(600);
  });

  it('las comillas o paréntesis de cierre no ocultan la puntuación', () => {
    expect(ms(token('vale,»'))).toBe(300);
    expect(ms(token('(esto),'))).toBe(300);
  });

  it('los guiones dentro de una palabra no cuentan como pausa', () => {
    expect(ms(token('bien-estar'))).toBeCloseTo(220);
  });

  describe('palabras largas', () => {
    it('hasta 8 letras no hay extra', () => {
      expect(ms(token('distanci'))).toBe(200); // 8 letras
    });

    it('+10 % por cada letra a partir de la 9.ª', () => {
      expect(ms(token('distancia'))).toBeCloseTo(220); // 9 letras
      expect(ms(token('pensamiento'))).toBeCloseTo(260); // 11 letras
    });

    it('el extra por longitud tiene un tope del 100 %', () => {
      expect(ms(token('anticonstitucionalmente'))).toBeCloseTo(400); // 23 letras
    });

    it('la puntuación no cuenta como letra', () => {
      expect(ms(token('«distanci»'))).toBe(200);
    });

    it('el extra por longitud se suma al de puntuación', () => {
      expect(ms(token('pensamiento.', { sentenceEnd: true }))).toBeCloseTo(460);
    });
  });

  it('acepta otras pausas', () => {
    const pauses = { ...DEFAULT_PAUSES, sentence: 3, longWordLetters: 3 };
    expect(tokenDurationMs(token('hola.', { sentenceEnd: true }), 300, pauses)).toBeCloseTo(820);
  });

  it('escala con la velocidad', () => {
    expect(tokenDurationMs(token('fin.', { sentenceEnd: true }), 600)).toBe(200);
  });
});

describe('remainingMs', () => {
  const durations = [100, 200, 300, 400];

  it('suma lo que falta desde la palabra actual (incluida)', () => {
    expect(remainingMs(durations, 0)).toBe(1000);
    expect(remainingMs(durations, 2)).toBe(700);
    expect(remainingMs(durations, 3)).toBe(400);
  });

  it('fuera de rango: todo al principio, nada al final', () => {
    expect(remainingMs(durations, -5)).toBe(1000);
    expect(remainingMs(durations, 10)).toBe(0);
    expect(remainingMs([], 0)).toBe(0);
  });
});

describe('formatRemaining', () => {
  const MIN = 60_000;

  it('menos de medio minuto', () => {
    expect(formatRemaining(0)).toBe('menos de 1 min');
    expect(formatRemaining(29_000)).toBe('menos de 1 min');
  });

  it('minutos redondeados', () => {
    expect(formatRemaining(30_000)).toBe('1 min');
    expect(formatRemaining(12 * MIN + 20_000)).toBe('12 min');
    expect(formatRemaining(59 * MIN)).toBe('59 min');
  });

  it('horas y minutos', () => {
    expect(formatRemaining(60 * MIN)).toBe('1 h');
    expect(formatRemaining(65 * MIN)).toBe('1 h 5 min');
    expect(formatRemaining(150 * MIN)).toBe('2 h 30 min');
  });
});

describe('fórmulas', () => {
  /** Token de fórmula con el LaTeX dado. */
  const formula = (tex: string, display = false, flags: Partial<Omit<Token, 'text'>> = {}): Token =>
    token(`$${tex}$`, { ...flags, formula: { tex, display, before: '', after: '' } });

  it('una fórmula corta vale el mínimo: 3 palabras', () => {
    expect(formulaWords('x^2', false)).toBe(3);
    expect(ms(formula('x^2'))).toBe(600);
  });

  it('suma una palabra por cada 6 caracteres de LaTeX', () => {
    expect(formulaWords('a'.repeat(6), false)).toBe(4);
    expect(formulaWords('a'.repeat(23), false)).toBe(6);
  });

  it('tiene un máximo de 15 palabras', () => {
    expect(formulaWords('a'.repeat(500), false)).toBe(15);
    expect(ms(formula('a'.repeat(500)))).toBe(3000);
  });

  it('las de bloque duran un 50 % más', () => {
    expect(formulaWords('x^2', true)).toBe(4.5);
    expect(ms(formula('x^2', true))).toBe(900);
  });

  it('no suma el extra de palabra larga, pero sí la puntuación', () => {
    expect(ms(formula('abcdefghijk'))).toBe(800); // 3 + 1 palabras, sin extra por letras
    expect(ms(formula('x', false, { sentenceEnd: true }))).toBe(800); // 3 + 1 por fin de frase
  });

  it('acepta otros valores', () => {
    const pauses = { ...DEFAULT_PAUSES, formulaMinWords: 5, formulaDisplay: 1 };
    expect(formulaWords('x', true, pauses)).toBe(10);
  });
});
