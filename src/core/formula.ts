// Detector de fórmulas LaTeX en un texto. Lógica pura, sin DOM.
// Lo usan el tokenizador (cada fórmula es una sola palabra) y el limpiador de Markdown
// (para no tocar lo que hay dentro de una fórmula).

export interface FormulaMatch {
  /** Posición en el texto: [start, end). */
  start: number;
  end: number;
  /** La fórmula tal cual, con sus delimitadores (`$x^2$`). */
  raw: string;
  /** Solo el contenido LaTeX, sin delimitadores ni espacios de los extremos (`x^2`). */
  tex: string;
  /** De bloque (`$$…$$`, `\[…\]`) o en línea (`$…$`, `\(…\)`). */
  display: boolean;
}

/**
 * Delimitadores, en orden de prioridad: primero los de bloque, para que `$$x$$`
 * no se lea como dos fórmulas `$…$`. El grupo 1 es el contenido.
 */
const DELIMITERS: readonly { pattern: RegExp; display: boolean }[] = [
  { pattern: /(?<!\\)\$\$([\s\S]+?)\$\$/g, display: true },
  { pattern: /\\\[([\s\S]+?)\\\]/g, display: true },
  { pattern: /\\\(([\s\S]+?)\\\)/g, display: false },
  // $…$ en una línea: sin espacio tras el primer $ ni antes del segundo, y sin un número
  // justo detrás (para no confundir importes como "$5 y $10"). Un \$ no abre fórmula.
  { pattern: /(?<!\\)\$(?=\S)([^$\n]*?\S)\$(?!\d)/g, display: false },
];

/** Carácter de relleno para tapar lo ya encontrado sin cambiar las posiciones. */
const MASK = '';

/** Todas las fórmulas del texto, ordenadas por posición y sin solaparse. */
export function findFormulas(text: string): FormulaMatch[] {
  const found: FormulaMatch[] = [];
  let masked = text;

  for (const { pattern, display } of DELIMITERS) {
    for (const match of masked.matchAll(pattern)) {
      const start = match.index;
      const end = start + match[0].length;
      found.push({
        start,
        end,
        raw: text.slice(start, end),
        tex: (match[1] ?? '').trim(),
        display,
      });
    }
    // Tapa lo encontrado para que los delimitadores siguientes no lo vuelvan a leer.
    for (const { start, end } of found) {
      masked = masked.slice(0, start) + MASK.repeat(end - start) + masked.slice(end);
    }
  }

  return found.sort((a, b) => a.start - b.start);
}

/** Sustituye cada fórmula del texto por lo que devuelva `replace`. */
export function replaceFormulas(text: string, replace: (formula: FormulaMatch) => string): string {
  let result = '';
  let cursor = 0;
  for (const formula of findFormulas(text)) {
    result += text.slice(cursor, formula.start) + replace(formula);
    cursor = formula.end;
  }
  return result + text.slice(cursor);
}
