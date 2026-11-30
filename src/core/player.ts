// Reproductor RSVP: avanza por las palabras de un texto a una velocidad dada.
// Lógica pura, sin DOM: solo usa setTimeout/clearTimeout, que en los tests se simulan.

/** Velocidad por defecto hasta que se pueda ajustar (tarea 1.6). */
export const DEFAULT_WPM = 300;

/** Milisegundos que se muestra cada palabra a una velocidad de `wpm` palabras por minuto. */
export function wordDurationMs(wpm: number): number {
  if (!Number.isFinite(wpm) || wpm <= 0) {
    throw new RangeError(`WPM must be a positive number, got ${wpm}`);
  }
  return 60_000 / wpm;
}

export interface PlayerOptions {
  /** Número de palabras del texto. */
  length: number;
  /** Velocidad en palabras por minuto. */
  wpm: number;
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

export function createPlayer({ length, wpm, onWord, onEnd }: PlayerOptions): Player {
  // Se valida al crear, para que un WPM inválido falle pronto y no a mitad de la lectura.
  const duration = wordDurationMs(wpm);
  const lastIndex = Math.max(length - 1, 0);

  let index = 0;
  let playing = false;
  let ended = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const clearTimer = () => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
  };

  // Cada palabra programa la siguiente: así en la 1.5 cada una podrá durar distinto.
  const scheduleNext = () => {
    clearTimer();
    timer = setTimeout(step, duration);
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
