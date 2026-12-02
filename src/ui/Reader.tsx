import { splitAtOrp } from '../core/orp.ts';
import type { Token } from '../core/tokenizer.ts';
import { Formula } from './Formula.tsx';

interface ReaderProps {
  /** Palabra (o fórmula) que se muestra en el centro de la pantalla. */
  token: Token | undefined;
  /** Atenuada (en pausa), para que se vea por dónde iba sin que distraiga. */
  dimmed?: boolean;
}

// Muestra una sola palabra con su letra ORP resaltada y siempre en el mismo punto
// horizontal, o una fórmula dibujada y centrada. No gestiona eventos: eso lo hace quien lo usa.
export function Reader({ token, dimmed = false }: ReaderProps) {
  const dimmedClass = dimmed ? ' reader--dimmed' : '';

  if (token?.formula) {
    return (
      <div class={`reader reader--formula${dimmedClass}`} aria-live="polite">
        <Formula token={{ ...token, formula: token.formula }} />
      </div>
    );
  }

  const word = token?.text ?? '';
  const { before, pivot, after } = splitAtOrp(word);
  // Como la letra ORP va fija en el centro, la palabra necesita el doble del lado más largo.
  // --chars: el CSS reduce la letra si eso no cabe en pantalla.
  const chars = 2 * Math.max(Array.from(before).length, Array.from(after).length) + 1;

  return (
    <div class={`reader${dimmedClass}`} style={{ '--chars': chars }} aria-live="polite">
      <div class="reader__word" aria-label={word}>
        <span class="reader__before">{before}</span>
        <span class="reader__pivot">{pivot}</span>
        <span class="reader__after">{after}</span>
      </div>
    </div>
  );
}
