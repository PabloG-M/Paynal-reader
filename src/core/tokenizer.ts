// Tokenizador: convierte un texto en la lista de palabras que el lector muestra una a una.
// Lógica pura, sin DOM.

export interface Token {
  /** Palabra tal cual, con su puntuación pegada. */
  text: string;
  /** Cierra una frase: acaba en . ! ? … (con posibles comillas o paréntesis de cierre detrás). */
  sentenceEnd: boolean;
  /** Es la última palabra de su párrafo (antes de una línea en blanco o al final del texto). */
  paragraphEnd: boolean;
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

export function tokenize(text: string): Token[] {
  const normalized = text.normalize('NFC').replace(/\r\n?/g, '\n');
  return normalized.split(PARAGRAPH_BREAK).flatMap(tokenizeParagraph);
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
