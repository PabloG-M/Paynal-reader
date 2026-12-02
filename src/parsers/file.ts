// Archivo cargado -> texto listo para leer, según su tipo. Lógica pura, sin DOM.

import { decodeText } from './decode.ts';
import { markdownToText } from './markdown.ts';

/** Extensiones admitidas, para el selector de archivos. */
export const SUPPORTED_EXTENSIONS = ['.txt', '.md', '.markdown'] as const;

export class UnsupportedFileError extends Error {
  constructor(fileName: string) {
    super(`Unsupported file type: ${fileName}`);
    this.name = 'UnsupportedFileError';
  }
}

/** Convierte el contenido de un archivo en texto. Los `.md` se limpian; los `.txt` no. */
export function parseFile(fileName: string, bytes: Uint8Array): string {
  const extension = /\.[^.]+$/.exec(fileName.toLowerCase())?.[0];
  const text = decodeText(bytes);

  switch (extension) {
    case '.txt':
      return text;
    case '.md':
    case '.markdown':
      return markdownToText(text);
    default:
      throw new UnsupportedFileError(fileName);
  }
}
