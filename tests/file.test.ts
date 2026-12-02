import { describe, expect, it } from 'vitest';
import { decodeText } from '../src/parsers/decode.ts';
import { parseFile, UnsupportedFileError } from '../src/parsers/file.ts';

const utf8 = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('decodeText', () => {
  it('lee UTF-8', () => {
    expect(decodeText(utf8('Canción española: ñ, ü, €'))).toBe('Canción española: ñ, ü, €');
  });

  it('quita la marca BOM de UTF-8', () => {
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, ...utf8('hola')]))).toBe('hola');
  });

  it('si no es UTF-8 válido, lo lee como windows-1252', () => {
    // "Canción €" en windows-1252: ó = 0xF3, € = 0x80
    const bytes = new Uint8Array([0x43, 0x61, 0x6e, 0x63, 0x69, 0xf3, 0x6e, 0x20, 0x80]);
    expect(decodeText(bytes)).toBe('Canción €');
  });

  it('lee UTF-16 con marca BOM (little y big endian)', () => {
    expect(decodeText(new Uint8Array([0xff, 0xfe, 0x68, 0x00, 0xf3, 0x00]))).toBe('hó');
    expect(decodeText(new Uint8Array([0xfe, 0xff, 0x00, 0x68, 0x00, 0xf3]))).toBe('hó');
  });

  it('un archivo vacío da un texto vacío', () => {
    expect(decodeText(new Uint8Array())).toBe('');
  });
});

describe('parseFile', () => {
  it('deja los .txt tal cual', () => {
    expect(parseFile('notas.txt', utf8('**no es markdown**'))).toBe('**no es markdown**');
  });

  it('limpia los .md y .markdown', () => {
    expect(parseFile('apuntes.md', utf8('# Tema\n\n**Hola**'))).toBe('Tema\n\nHola');
    expect(parseFile('apuntes.markdown', utf8('*hola*'))).toBe('hola');
  });

  it('no distingue mayúsculas en la extensión', () => {
    expect(parseFile('APUNTES.MD', utf8('*hola*'))).toBe('hola');
  });

  it('rechaza otros tipos de archivo', () => {
    expect(() => parseFile('libro.pdf', utf8(''))).toThrow(UnsupportedFileError);
    expect(() => parseFile('sin-extension', utf8(''))).toThrow(UnsupportedFileError);
  });
});

describe('fórmulas en archivos .md', () => {
  it('llegan intactas al tokenizador como un solo token', async () => {
    const { tokenize } = await import('../src/core/tokenizer.ts');
    const text = parseFile('apuntes.md', utf8('# Tema\n\nLa **energía** es $E = m c^2$, ¿no?'));
    const formula = tokenize(text).find((token) => token.formula);
    expect(formula?.text).toBe('$E = m c^2$,');
    expect(formula?.formula?.tex).toBe('E = m c^2');
  });
});
