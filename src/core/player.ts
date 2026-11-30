// Reproductor RSVP: avanza por las palabras de un texto, cada una el tiempo que le toque.
// Lógica pura, sin DOM: solo usa setTimeout/clearTimeout, que en los tests se simulan.
// No sabe nada de velocidad ni de puntuación: la duración de cada palabra se la dan (ver timing.ts).

export interface PlayerOptions {
  /** Número de palabras del texto. */
  length: number;
  /** Milisegundos que se muestra la palabra `index`. */
  durationMs: (index: number) => number;
  /** Se llama cada vez que cambia la palabra actual. */
  onWord: (index: number) => void;
  /** Se llama cuando la última palabra ha estado en pantalla su tiempo. */
  onEnd?: () => void;
}

export interface Player {
  /** Empieza o reanuda. Si ya había terminado, vuelve a empezar desde la primera palabra. */
  play: () => void;
  pause: () => void;
  isPlaying: () => boolean;
  /** Salta a una palabra (se ajusta al rango válido). Si estaba reproduciendo, sigue desde ahí. */
  seek: (index: number) => void;
  /** Índice de la palabra actual. */
  index: () => number;
}

export function createPlayer({ length, durationMs, onWord, onEnd }: PlayerOptions): Player {
  const lastIndex = Math.max(length - 1, 0);

  let index = 0;
  let playing = false;
  let ended = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const clearTimer = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };

  // Cada palabra programa la siguiente con su propia duración.
  const scheduleNext = () => {
    clearTimer();
    timer = setTimeout(step, durationMs(index));
  };

  const step = () => {
    timer = undefined;
    if (index >= lastIndex) {
      playing = false;
      ended = true;
      onEnd?.();
      return;
    }
    index += 1;
    onWord(index);
    scheduleNext();
  };

  return {
    play() {
      if (playing || length === 0) return;
      if (ended) {
        ended = false;
        index = 0;
        onWord(index);
      }
      playing = true;
      scheduleNext();
    },
    pause() {
      clearTimer();
      playing = false;
    },
    isPlaying: () => playing,
    seek(target) {
      if (length === 0) return;
      index = Math.min(Math.max(Math.trunc(target), 0), lastIndex);
      ended = false;
      onWord(index);
      if (playing) scheduleNext();
    },
    index: () => index,
  };
}
