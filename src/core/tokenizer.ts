// Tokenizador: convierte un texto en la lista de palabras que el lector muestra una a una.
// Lógica pura, sin DOM.

import { replaceFormulas, type FormulaMatch } from './formula.ts';

/** Fórmula LaTeX que ocupa el token entero (ver formula.ts). */
export interface TokenFormula {
  /** Contenido LaTeX, sin delimitadores. */
  tex: string;
  /** De bloque (`$$…$$`, `\[…\]`) o en línea. */
  display: boolean;
  /** Lo que va pegado delante, sin espacio (p. ej. `(`). */
  before: string;
  /** Lo que va pegado detrás, sin espacio (p. ej. `),`). */
  after: string;
}

export interface Token {
  /** Palabra tal cual, con su puntuación pegada. Si es una fórmula, incluye sus delimitadores. */
  text: string;
  /** Cierra una frase: acaba en . ! ? … (con posibles comillas o paréntesis de cierre detrás). */
  sentenceEnd: boolean;
  /** Es la última palabra de su párrafo (antes de una línea en blanco o al final del texto). */
  paragraphEnd: boolean;
  /** Solo si el token es una fórmula. */
  formula?: TokenFormula;
}

/** Línea en blanco (puede contener espacios): separa párrafos. */
const PARAGRAPH_BREAK = /\n\s*\n/;
/** Cualquier espacio en blanco, incluidos tabuladores, saltos de línea y espacios no separables. */
const WHITESPACE = /\s+/;
/** Un fragmento con alguna letra o número es una palabra; si no, es puntuación suelta. */
const HAS_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
/** Signos de apertura: se pegan a la palabra siguiente sin espacio (`¿ qué` -> `¿qué`). */
const OPENING_ONLY = /^[¿¡([{«“‘„]+$/u;
/** Signos de cierre: se pegan a la palabra anterior sin espacio (`hola ,` -> `hola,`). */
const CLOSING_ONLY = /^[.,;:!?…‽)\]}»”’%]+$/u;
/** Fin de frase, permitiendo comillas o paréntesis de cierre después del signo. */
const SENTENCE_END = /[.!?…‽][)\]}"'»”’]*$/u;

/** Marcador que sustituye a cada fórmula mientras se divide el texto (zona Unicode privada). */
const SLOT = /(\d+)/g;

export function tokenize(text: string): Token[] {
  const normalized = text.normalize('NFC').replace(/\r\n?/g, '\n');

  // Cada fórmula se cambia por un marcador sin espacios, para que cuente como una sola
  // palabra aunque tenga espacios o saltos de línea dentro.
  const formulas: FormulaMatch[] = [];
  const withSlots = replaceFormulas(normalized, (formula) => {
    formulas.push(formula);
    return `${formulas.length - 1}`;
  });

  return withSlots
    .split(PARAGRAPH_BREAK)
    .flatMap(tokenizeParagraph)
    .map((token) => restoreFormula(token, formulas));
}

/** Devuelve las fórmulas a su sitio y marca el token como fórmula. */
function restoreFormula(token: Token, formulas: readonly FormulaMatch[]): Token {
  const first = new RegExp(SLOT.source).exec(token.text);
  if (!first) return token;

  const restore = (text: string) =>
    text.replace(SLOT, (_, i: string) => formulas[Number(i)]?.raw ?? '');
  const formula = formulas[Number(first[1])];
  const text = restore(token.text);
  if (!formula) return { ...token, text };

  return {
    ...token,
    text,
    // Se calcula sobre el texto ya restaurado (p. ej. `$x=1$.` cierra frase).
    sentenceEnd: SENTENCE_END.test(text),
    formula: {
      tex: formula.tex,
      display: formula.display,
      before: token.text.slice(0, first.index),
      after: restore(token.text.slice(first.index + first[0].length)),
    },
  };
}

function tokenizeParagraph(paragraph: string): Token[] {
  const pieces = paragraph.split(WHITESPACE).filter((piece) => piece.length > 0);
  const words = attachLoosePunctuation(pieces);
  return words.map((word, i) => ({
    text: word,
    sentenceEnd: SENTENCE_END.test(word),
    paragraphEnd: i === words.length - 1,
  }));
}

/**
 * Pega los signos sueltos (fragmentos sin letras ni números) a una palabra vecina,
 * para no mostrar nunca un signo solo en pantalla:
 * - los de apertura, a la palabra siguiente;
 * - el resto, a la anterior; si no hay anterior (inicio de párrafo), a la siguiente.
 * Si el párrafo no tiene ninguna palabra (p. ej. `***`), se conserva tal cual.
 */
function attachLoosePunctuation(pieces: string[]): string[] {
  const words: string[] = [];
  let prefix = '';

  for (const piece of pieces) {
    if (HAS_LETTER_OR_DIGIT.test(piece)) {
      words.push(prefix + piece);
      prefix = '';
      continue;
    }

    const lastIndex = words.length - 1;
    const last = words[lastIndex];
    if (OPENING_ONLY.test(piece) || last === undefined || prefix !== '') {
      prefix += OPENING_ONLY.test(piece) ? piece : `${piece} `;
    } else {
      words[lastIndex] = CLOSING_ONLY.test(piece) ? last + piece : `${last} ${piece}`;
    }
  }

  const rest = prefix.trim();
  if (rest !== '') {
    const lastIndex = words.length - 1;
    const last = words[lastIndex];
    if (last === undefined) {
      words.push(rest);
    } else {
      words[lastIndex] = `${last} ${rest}`;
    }
  }

  return words;
}
