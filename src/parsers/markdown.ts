// Markdown -> texto plano para leer palabra a palabra.
// Quita la sintaxis y deja el contenido; las fórmulas LaTeX se conservan intactas
// para la Fase 3. Lógica pura, sin DOM.

/** Marcadores (zona Unicode de uso privado) para proteger trozos que no se deben tocar. */
const SLOT_OPEN = '';
const SLOT_CLOSE = '';
const SLOT = /(\d+)/g;

/** Fórmulas: `$$…$$` y `\[…\]` (pueden ocupar varias líneas), `\(…\)` y `$…$`. */
const MATH = [
  /\$\$[\s\S]+?\$\$/g,
  /\\\[[\s\S]+?\\\]/g,
  /\\\([\s\S]+?\\\)/g,
  // $…$ en una línea: sin espacio tras el primer $ ni antes del segundo, y sin un número
  // justo detrás (para no confundir importes como "$5 y $10").
  /(?<!\\)\$(?=\S)[^$\n]*?(?<=\S)\$(?!\d)/g,
];

export function markdownToText(markdown: string): string {
  const slots: string[] = [];
  const protect = (content: string) => `${SLOT_OPEN}${slots.push(content) - 1}${SLOT_CLOSE}`;

  let text = markdown.replace(/\r\n?/g, '\n');
  text = removeFrontMatter(text);
  text = removeFencedCode(text);
  // El código en línea se queda sin las comillas invertidas y sin tocar su contenido.
  text = text.replace(/(`+)([^\n]+?)\1(?!`)/g, (_, _ticks: string, code: string) =>
    protect(code.trim()),
  );
  for (const pattern of MATH) {
    text = text.replace(pattern, (formula) => protect(formula));
  }
  // Escapes de Markdown (\* -> *): se protegen para que no cuenten como sintaxis.
  // No se tocan \( \) \[ \] ni \$, que son de LaTeX.
  text = text.replace(/\\([\\`*_{}#+\-.!>~|])/g, (_, char: string) => protect(char));
  text = text.replace(/<!--[\s\S]*?-->/g, '');

  text = text.split('\n').flatMap(convertLine).join('\n');
  text = convertInline(text);

  text = text.replace(SLOT, (_, i: string) => slots[Number(i)] ?? '');
  return text
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Cabecera YAML al principio del archivo (`---` … `---`). */
function removeFrontMatter(text: string): string {
  return text.replace(/^---\n[\s\S]*?\n---[^\S\n]*(?:\n|$)/, '');
}

/** Bloques de código entre ``` o ~~~: se quitan enteros. */
function removeFencedCode(text: string): string {
  const lines = text.split('\n');
  const kept: string[] = [];
  let fence: string | null = null;

  for (const line of lines) {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence === null) {
      if (marker) {
        fence = marker;
        kept.push(''); // el bloque separa párrafos
      } else {
        kept.push(line);
      }
    } else if (marker && marker[0] === fence[0] && marker.length >= fence.length) {
      fence = null;
    }
  }
  return kept.join('\n');
}

/** Convierte una línea según el tipo de bloque. Devuelve varias líneas para crear párrafos. */
function convertLine(rawLine: string): string[] {
  // Citas: se quitan los `>` (pueden estar anidados).
  const line = rawLine.replace(/^\s{0,3}(?:>\s?)+/, '');

  // Línea horizontal o subrayado de título (`---`, `***`, `===`): separa párrafos.
  if (/^\s{0,3}([-*_])(?:\s*\1){2,}\s*$/.test(line) || /^\s{0,3}=+\s*$/.test(line)) {
    return [''];
  }

  // Definición de enlace o nota al pie: `[ref]: url`, `[^1]: …`.
  if (/^\s{0,3}\[[^\]]+\]:\s*\S/.test(line)) return [];

  // Título: `# Título #` -> párrafo propio.
  const heading = /^\s{0,3}#{1,6}(?:\s+(.*?))?(?:\s+#+)?\s*$/.exec(line);
  if (heading) return ['', heading[1] ?? '', ''];

  // Elemento de lista (con o sin casilla `[ ]`/`[x]`) -> párrafo propio.
  const item = /^\s*(?:[-*+]|\d{1,9}[.)])\s+(?:\[[ xX]\]\s+)?(.*)$/.exec(line);
  if (item) return ['', item[1] ?? '', ''];

  // Tabla: se quita la fila de separación; cada fila es un párrafo con las celdas separadas.
  if (/^[\s|:-]+$/.test(line) && line.includes('|') && line.includes('-')) return [];
  if (/^\s*\|.*\|\s*$/.test(line)) {
    const cells = line
      .trim()
      .slice(1, -1)
      .split('|')
      .map((cell) => cell.trim())
      .filter((cell) => cell !== '');
    return ['', cells.join(' '), ''];
  }

  return [line];
}

/** Sintaxis dentro de las líneas: imágenes, enlaces, énfasis y HTML. */
function convertInline(text: string): string {
  let result = text
    // Imágenes: se quitan.
    .replace(/!\[[^\]]*\]\((?:[^()\n]|\([^()\n]*\))*\)/g, '')
    .replace(/!\[[^\]]*\]\[[^\]]*\]/g, '')
    // Llamadas a notas al pie: [^1]
    .replace(/\[\^[^\]]+\]/g, '')
    // Enlaces: queda el texto.
    .replace(/\[([^\]]+)\]\((?:[^()\n]|\([^()\n]*\))*\)/g, '$1')
    .replace(/\[([^\]]+)\]\[[^\]]*\]/g, '$1')
    // Enlaces automáticos <https://…>: queda la dirección.
    .replace(/<((?:https?|mailto):[^>\s]+)>/g, '$1')
    // Etiquetas HTML: se sustituyen por un espacio para no pegar palabras.
    .replace(/<\/?[A-Za-z][^>\n]*>/g, ' ');

  // Énfasis: se repite hasta que no cambie, para deshacer anidaciones (**a *b* c**).
  let previous: string;
  do {
    previous = result;
    result = result
      .replace(/(\*{1,3})(?=\S)([^*\n]*?\S)\1/g, '$2')
      // Con _ solo en límites de palabra, para no romper snake_case.
      .replace(/(^|[^\p{L}\p{N}_])(_{1,3})(?=\S)([^_\n]*?\S)\2(?![\p{L}\p{N}_])/gu, '$1$3')
      .replace(/~~(?=\S)([^~\n]*?\S)~~/g, '$1');
  } while (result !== previous);

  return result;
}
