// Dibujo de fórmulas con KaTeX. La librería (y su CSS con las tipografías) se descarga
// solo la primera vez que se necesita, para no hacer más pesada la app con textos normales.

import type { KatexOptions, renderToString } from 'katex';

/** Lo que se usa de KaTeX: basta con renderToString. */
export interface KatexLib {
  renderToString: typeof renderToString;
}

export type RenderResult = { ok: true; html: string } | { ok: false; error: string };

/**
 * Opciones de dibujo:
 * - trust: false -> una fórmula no puede meter enlaces (\href), clases ni HTML en la página;
 * - throwOnError: true -> si el LaTeX está mal, se muestra el texto original en vez de un error en rojo;
 * - strict: 'ignore' -> admite LaTeX algo "flojo" (p. ej. acentos dentro de fórmulas) sin quejarse;
 * - maxExpand / maxSize -> límites para que una fórmula extraña no bloquee la app.
 */
const OPTIONS: KatexOptions = {
  output: 'html',
  trust: false,
  throwOnError: true,
  strict: 'ignore',
  maxExpand: 1000,
  maxSize: 20,
};

/** Dibuja una fórmula. Nunca lanza errores: si falla, devuelve el motivo. */
export function renderFormula(katex: KatexLib, tex: string, display: boolean): RenderResult {
  try {
    return { ok: true, html: katex.renderToString(tex, { ...OPTIONS, displayMode: display }) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

let loaded: KatexLib | null = null;
let loading: Promise<KatexLib> | null = null;

/** KaTeX si ya está descargado; si no, null. */
export const loadedKatex = (): KatexLib | null => loaded;

/** Descarga KaTeX y su CSS (una sola vez, aunque se llame varias). */
export function loadKatex(): Promise<KatexLib> {
  loading ??= Promise.all([import('katex'), import('katex/dist/katex.min.css')])
    .then(([module]) => {
      loaded = module.default;
      return loaded;
    })
    .catch((error: unknown) => {
      loading = null; // para poder reintentarlo
      throw error;
    });
  return loading;
}
