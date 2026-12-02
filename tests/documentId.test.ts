import { describe, expect, it } from 'vitest';
import { documentId } from '../src/core/documentId.ts';

describe('documentId', () => {
  it('el mismo texto da siempre el mismo identificador', () => {
    expect(documentId('Hola, mundo.')).toBe(documentId('Hola, mundo.'));
  });

  it('textos distintos dan identificadores distintos', () => {
    expect(documentId('Hola, mundo.')).not.toBe(documentId('Hola, mundo!'));
    expect(documentId('ab')).not.toBe(documentId('ba'));
  });

  it('no le afectan los saltos de línea de Windows ni los espacios de los extremos', () => {
    expect(documentId('uno\r\ndos')).toBe(documentId('uno\ndos'));
    expect(documentId('  uno\ndos\n\n')).toBe(documentId('uno\ndos'));
  });

  it('no le afecta cómo estén escritos los acentos', () => {
    expect(documentId('café')).toBe(documentId('café'));
  });

  it('es una cadena corta y sin caracteres raros', () => {
    expect(documentId('x'.repeat(100_000))).toMatch(/^[0-9a-z]+-[0-9a-z]+$/);
  });

  it('apenas tiene colisiones en textos parecidos', () => {
    const ids = new Set(Array.from({ length: 10_000 }, (_, i) => documentId(`Texto número ${i}`)));
    expect(ids.size).toBe(10_000);
  });
});
