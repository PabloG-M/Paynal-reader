import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { renderFormula } from '../src/ui/katex.ts';

const render = (tex: string, display = false) => renderFormula(katex, tex, display);

describe('renderFormula', () => {
  it('dibuja las fórmulas habituales de unos apuntes', () => {
    const formulas = [
      'E = mc^2',
      "f'(a) = \\lim_{h \\to 0} \\frac{f(a + h) - f(a)}{h}",
      '\\int_0^1 x^2 \\, dx = \\frac{1}{3}',
      '\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}',
      '\\sqrt{a^2 + b^2}',
      '\\vec{v} \\in \\mathbb{R}^3',
      '\\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}',
      '\\begin{aligned} a &= b + c \\\\ &= d \\end{aligned}',
      '\\text{si } x > 0',
      'x = \\mathrm{velocidad} \\cdot t',
    ];
    for (const tex of formulas) {
      const result = render(tex, true);
      expect(result, tex).toMatchObject({ ok: true });
    }
  });

  it('devuelve HTML de KaTeX', () => {
    const result = render('x^2');
    expect(result.ok && result.html).toContain('class="katex"');
  });

  it('distingue fórmulas de bloque y en línea', () => {
    const display = render('x', true);
    const inline = render('x', false);
    expect(display.ok && display.html).toContain('katex-display');
    expect(inline.ok && inline.html).not.toContain('katex-display');
  });

  it('no lanza errores con LaTeX mal escrito: devuelve el motivo', () => {
    for (const tex of ['\\frac{a', '\\noexiste{x}', 'a^^b', '\\end{pmatrix}']) {
      const result = render(tex);
      expect(result.ok, tex).toBe(false);
      expect(!result.ok && result.error, tex).toBeTruthy();
    }
  });

  it('no deja que una fórmula meta enlaces ni HTML', () => {
    const link = render('\\href{javascript:alert(1)}{x}');
    expect(link.ok && link.html).not.toContain('javascript:');
    const htmlClass = render('\\htmlClass{evil}{x}');
    expect(htmlClass.ok && htmlClass.html).not.toContain('evil');
  });

  it('escapa el texto para que no se interprete como HTML', () => {
    const result = render('\\text{<img src=x onerror=alert(1)>}');
    expect(result.ok && result.html).not.toContain('<img');
  });
});
