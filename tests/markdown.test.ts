import { describe, expect, it } from 'vitest';
import { markdownToText } from '../src/parsers/markdown.ts';

/** Atajo para escribir Markdown de varias líneas en los tests. */
const md = (...lines: string[]): string => lines.join('\n');

describe('markdownToText', () => {
  it('deja el texto normal como está', () => {
    expect(markdownToText('Hola, ¿qué tal?')).toBe('Hola, ¿qué tal?');
  });

  it('acepta saltos de línea de Windows', () => {
    expect(markdownToText('uno\r\n\r\ndos')).toBe('uno\n\ndos');
  });

  describe('títulos', () => {
    it('quita las almohadillas y deja el título como párrafo propio', () => {
      expect(markdownToText(md('# Título', 'Texto'))).toBe('Título\n\nTexto');
      expect(markdownToText('### Sección ###')).toBe('Sección');
    });

    it('quita el subrayado de los títulos con === y ---', () => {
      expect(markdownToText(md('Título', '===', 'Texto'))).toBe('Título\n\nTexto');
      expect(markdownToText(md('Título', '---', 'Texto'))).toBe('Título\n\nTexto');
    });

    it('no confunde una almohadilla sin espacio con un título', () => {
      expect(markdownToText('#etiqueta')).toBe('#etiqueta');
    });
  });

  describe('énfasis', () => {
    it('quita negrita, cursiva y tachado', () => {
      expect(markdownToText('**negrita** *cursiva* ***ambas*** ~~tachado~~')).toBe(
        'negrita cursiva ambas tachado',
      );
      expect(markdownToText('__negrita__ y _cursiva_')).toBe('negrita y cursiva');
    });

    it('deshace énfasis anidados', () => {
      expect(markdownToText('**muy *importante* esto**')).toBe('muy importante esto');
    });

    it('no toca los guiones bajos dentro de palabras', () => {
      expect(markdownToText('la variable snake_case_name')).toBe('la variable snake_case_name');
    });

    it('no toca asteriscos sueltos', () => {
      expect(markdownToText('5 * 3 = 15')).toBe('5 * 3 = 15');
    });
  });

  describe('enlaces e imágenes', () => {
    it('deja solo el texto de los enlaces', () => {
      expect(markdownToText('Mira [la web](https://example.com) ya')).toBe('Mira la web ya');
      expect(markdownToText('Con [paréntesis](https://es.wikipedia.org/wiki/A_(b)) dentro')).toBe(
        'Con paréntesis dentro',
      );
    });

    it('resuelve los enlaces por referencia y quita sus definiciones', () => {
      expect(markdownToText(md('Un [enlace][ref] aquí', '', '[ref]: https://example.com'))).toBe(
        'Un enlace aquí',
      );
    });

    it('quita las imágenes', () => {
      expect(markdownToText('Antes ![un gráfico](img.png) después')).toBe('Antes  después');
    });

    it('deja la dirección de los enlaces automáticos', () => {
      expect(markdownToText('Ver <https://example.com>')).toBe('Ver https://example.com');
    });

    it('quita las llamadas y definiciones de notas al pie', () => {
      expect(markdownToText(md('Dato[^1] curioso', '', '[^1]: Fuente.'))).toBe('Dato curioso');
    });
  });

  describe('listas y citas', () => {
    it('quita las marcas de lista y hace un párrafo por elemento', () => {
      expect(markdownToText(md('- uno', '* dos', '+ tres'))).toBe('uno\n\ndos\n\ntres');
      expect(markdownToText(md('1. primero', '2) segundo'))).toBe('primero\n\nsegundo');
    });

    it('quita las casillas de las listas de tareas', () => {
      expect(markdownToText(md('- [ ] pendiente', '- [x] hecha'))).toBe('pendiente\n\nhecha');
    });

    it('quita las marcas de cita, también anidadas', () => {
      expect(markdownToText(md('> Una cita', '> > anidada'))).toBe('Una cita\nanidada');
    });
  });

  describe('código', () => {
    it('quita los bloques de código enteros', () => {
      expect(markdownToText(md('Antes', '```js', 'const a = 1;', '```', 'Después'))).toBe(
        'Antes\n\nDespués',
      );
      expect(markdownToText(md('Antes', '~~~', '# no es un título', '~~~', 'Después'))).toBe(
        'Antes\n\nDespués',
      );
    });

    it('quita un bloque de código sin cerrar hasta el final', () => {
      expect(markdownToText(md('Antes', '```', 'código'))).toBe('Antes');
    });

    it('deja el código en línea sin comillas y sin tocar su contenido', () => {
      expect(markdownToText('usa `npm run **dev**` para arrancar')).toBe(
        'usa npm run **dev** para arrancar',
      );
    });
  });

  describe('otros elementos', () => {
    it('quita las líneas horizontales', () => {
      expect(markdownToText(md('uno', '', '***', '', 'dos'))).toBe('uno\n\ndos');
    });

    it('convierte las tablas en párrafos con las celdas separadas', () => {
      expect(
        markdownToText(md('| Nombre | Edad |', '| --- | :-: |', '| Ana | 30 |', '|---|')),
      ).toBe('Nombre Edad\n\nAna 30');
    });

    it('quita las etiquetas y comentarios HTML', () => {
      expect(markdownToText('uno<br>dos <!-- nota --> <b>tres</b>')).toBe('uno dos   tres');
    });

    it('quita la cabecera YAML del principio', () => {
      expect(markdownToText(md('---', 'title: Hola', 'tags: [a]', '---', 'Texto'))).toBe('Texto');
    });

    it('resuelve los escapes de Markdown', () => {
      expect(markdownToText('\\*no cursiva\\* y \\# no título')).toBe('*no cursiva* y # no título');
    });
  });

  describe('fórmulas LaTeX', () => {
    it('no toca las fórmulas en línea', () => {
      expect(markdownToText('Sea $a_1 * b_2 * c$ un producto')).toBe('Sea $a_1 * b_2 * c$ un producto');
      expect(markdownToText('Sea \\(x_i^2\\) algo')).toBe('Sea \\(x_i^2\\) algo');
    });

    it('no toca las fórmulas en bloque, aunque ocupen varias líneas', () => {
      expect(markdownToText(md('$$', '\\sum_{i=1}^n *x_i*', '- y', '$$'))).toBe(
        md('$$', '\\sum_{i=1}^n *x_i*', '- y', '$$'),
      );
      expect(markdownToText('\\[ \\int_0^1 f \\]')).toBe('\\[ \\int_0^1 f \\]');
    });

    it('no confunde importes en dólares con fórmulas', () => {
      expect(markdownToText('Cuesta $5 y *no* $10')).toBe('Cuesta $5 y no $10');
    });

    it('deja los dólares escapados como están', () => {
      expect(markdownToText('Precio \\$5 o \\$10')).toBe('Precio \\$5 o \\$10');
    });
  });

  it('junta varias líneas en blanco seguidas en una sola separación', () => {
    expect(markdownToText('uno\n\n\n\n\ndos')).toBe('uno\n\ndos');
  });
});
