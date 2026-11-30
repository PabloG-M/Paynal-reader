interface ReaderProps {
  /** Palabra que se muestra en el centro de la pantalla. */
  word: string;
}

// Muestra una sola palabra centrada. No gestiona eventos: eso lo hace quien lo usa.
export function Reader({ word }: ReaderProps) {
  return (
    <div class="reader" aria-live="polite">
      {/* --chars: el CSS reduce la letra en palabras largas para que quepan en pantalla */}
      <span class="reader__word" style={{ '--chars': Math.max(word.length, 1) }}>
        {word}
      </span>
    </div>
  );
}
