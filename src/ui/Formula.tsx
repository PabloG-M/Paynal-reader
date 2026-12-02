import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Token, TokenFormula } from '../core/tokenizer.ts';
import { loadedKatex, loadKatex, renderFormula, type KatexLib } from './katex.ts';

interface FormulaProps {
  /** Token que es una fórmula (token.formula definido). */
  token: Token & { formula: TokenFormula };
}

/** Alto máximo de una fórmula, como fracción de la pantalla (deja sitio al panel de pausa). */
const MAX_HEIGHT_FRACTION = 0.5;

/** KaTeX, descargándolo la primera vez. null mientras se descarga; 'error' si no se pudo. */
function useKatex(): KatexLib | null | 'error' {
  const [katex, setKatex] = useState<KatexLib | null | 'error'>(loadedKatex);
  useEffect(() => {
    if (katex) return;
    let active = true;
    loadKatex().then(
      (lib) => active && setKatex(lib),
      () => active && setKatex('error'),
    );
    return () => {
      active = false;
    };
  }, [katex]);
  return katex;
}

/**
 * Muestra una fórmula dibujada con KaTeX, centrada y con su puntuación pegada.
 * Si no cabe en pantalla, se reduce lo justo. Si el LaTeX está mal (o KaTeX no se pudo
 * descargar), muestra el texto original.
 */
export function Formula({ token }: FormulaProps) {
  const katex = useKatex();
  const boxRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLSpanElement>(null);
  const [scale, setScale] = useState(1);

  const { tex, display, before, after } = token.formula;
  const result = katex && katex !== 'error' ? renderFormula(katex, tex, display) : null;

  // Ajusta el tamaño para que la fórmula quepa entera (ancho y alto). Se vuelve a medir
  // cuando cambia su tamaño: al terminar de cargar las tipografías de KaTeX la fórmula se
  // ensancha, y al girar el móvil cambia el espacio disponible.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const content = contentRef.current;
    if (!box || !content) return;
    const measure = () => {
      // offsetWidth/Height no cuentan el scale() ya aplicado
      const width = content.offsetWidth;
      const height = content.offsetHeight;
      if (width === 0 || height === 0) return;
      const fitWidth = box.clientWidth / width;
      const fitHeight = (window.innerHeight * MAX_HEIGHT_FRACTION) / height;
      setScale(Math.min(1, fitWidth, fitHeight));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(content);
    return () => observer.disconnect();
  }, [token, katex]);

  // Mientras se descarga KaTeX, o si falla, se muestra el texto original.
  const fallback = !result || !result.ok;

  return (
    <div class="formula" ref={boxRef} aria-label={token.text}>
      <span
        ref={contentRef}
        class={`formula__content${display ? ' formula__content--display' : ''}${
          fallback ? ' formula__content--raw' : ''
        }`}
        style={{ transform: `scale(${scale})` }}
        title={result && !result.ok ? `Fórmula no válida: ${result.error}` : undefined}
      >
        {fallback ? (
          token.text
        ) : (
          <>
            {before}
            {/* HTML generado por KaTeX con trust: false (sin enlaces ni HTML de la fórmula) */}
            <span dangerouslySetInnerHTML={{ __html: result.html }} />
            {after}
          </>
        )}
      </span>
    </div>
  );
}
