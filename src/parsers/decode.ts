// Bytes de un archivo de texto -> string, adivinando la codificación.
// Lógica pura, sin DOM (TextDecoder existe también en Node).

/**
 * Decodifica un archivo de texto:
 * - con marca BOM de UTF-16 (el "Unicode" del Bloc de notas), como UTF-16;
 * - si es UTF-8 válido, como UTF-8 (quitando la BOM si la tiene);
 * - si no, como windows-1252, la codificación antigua de Windows en español.
 */
export function decodeText(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}
