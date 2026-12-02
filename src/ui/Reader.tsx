import { splitAtOrp } from '../core/orp.ts';

interface ReaderProps {
  /** Palabra que se muestra en el centro de la pantalla. */
  word: string;
  /** Atenuada (en pausa), para que se vea por dónde iba sin que distraiga. */
  dimmed?: boolean;
}

// Muestra una sola palabra con su letra ORP resaltada y siempre en el mismo punto
// horizontal. No gestiona eventos: eso lo hace quien lo usa.
export function Reader({ word, dimmed = false }: ReaderProps) {
  const { before, pivot, after } = splitAtOrp(word);
  // Como la letra ORP va fija en el centro, la palabra necesita el doble del lado más largo.
  // --chars: el CSS reduce la letra si eso no cabe en pantalla.
  const chars = 2 * Math.max(Array.from(before).length, Array.from(after).length) + 1;

  return (
    <div
      class={`reader${dimmed ? ' reader--dimmed' : ''}`}
      style={{ '--chars': chars }}
      aria-live="polite"
    >
      <div class="reader__word" aria-label={word}>
        <span class="reader__before">{before}</span>
        <span class="reader__pivot">{pivot}</span>
        <span class="reader__after">{after}</span>
      </div>
    </div>
  );
}
