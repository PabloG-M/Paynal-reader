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
  /**
   * Palabras en las que la lectura se detiene sola al llegar (p. ej. fórmulas), hasta
   * que se llame a play(). Al reanudar, pasa directamente a la palabra siguiente.
   */
  stopAt?: (index: number) => boolean;
  /** Se llama cuando la lectura se detiene sola en una de esas palabras. */
  onStop?: (index: number) => void;
}

export interface Player {
  /**
   * Empieza o reanuda. Si ya había terminado, vuelve a empezar desde la primera palabra.
   * Si se había detenido sola en una palabra de `stopAt`, sigue por la siguiente.
   */
  play: () => void;
  pause: () => void;
  isPlaying: () => boolean;
  /** Si está detenida sola en una palabra de `stopAt` (y no pausada a mano). */
  isStopped: () => boolean;
  /** Salta a una palabra (se ajusta al rango válido). Si estaba reproduciendo, sigue desde ahí. */
  seek: (index: number) => void;
  /** Índice de la palabra actual. */
  index: () => number;
}

export function createPlayer({
  length,
  durationMs,
  onWord,
  onEnd,
  stopAt,
  onStop,
}: PlayerOptions): Player {
  const lastIndex = Math.max(length - 1, 0);

  let index = 0;
  let playing = false;
  let ended = false;
  let stopped = false;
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
    if (stopAt?.(index)) {
      playing = false;
      stopped = true;
      onStop?.(index);
      return;
    }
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
      if (stopped) {
        // Ya se ha visto la palabra en la que se detuvo: sigue por la siguiente.
        stopped = false;
        step();
        return;
      }
      scheduleNext();
    },
    pause() {
      clearTimer();
      playing = false;
      stopped = false;
    },
    isPlaying: () => playing,
    isStopped: () => stopped,
    seek(target) {
      if (length === 0) return;
      index = Math.min(Math.max(Math.trunc(target), 0), lastIndex);
      ended = false;
      stopped = false;
      onWord(index);
      if (playing) scheduleNext();
    },
    index: () => index,
  };
}
