// Huella de un texto, para reconocer el mismo documento entre visitas. Lógica pura, sin DOM.

/**
 * Hash cyrb53 (53 bits): rápido, sin dependencias y con muy pocas colisiones para este uso.
 * No es criptográfico; solo sirve para distinguir documentos.
 */
function cyrb53(text: string, seed = 0): number {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

/**
 * Identificador de un documento a partir de su texto. No cambia por diferencias que no
 * afectan a la lectura: saltos de línea de Windows, espacios al principio y al final, o
 * acentos escritos de dos formas distintas (NFC).
 */
export function documentId(text: string): string {
  const normalized = text.normalize('NFC').replace(/\r\n?/g, '\n').trim();
  return `${normalized.length.toString(36)}-${cyrb53(normalized).toString(36)}`;
}
