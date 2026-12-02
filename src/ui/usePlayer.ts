import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { createPlayer, type Player } from '../core/player.ts';
import { tokenDurationMs } from '../core/timing.ts';
import type { Token } from '../core/tokenizer.ts';

export interface PlayerState {
  /** Índice de la palabra que se muestra. */
  index: number;
  playing: boolean;
  /** La lectura llegó al final (hasta que se vuelva a empezar). */
  ended: boolean;
  /** Se detuvo sola en una fórmula (modo «parar en cada fórmula»), no por una pausa manual. */
  stopped: boolean;
  /** Milisegundos de cada palabra a la velocidad actual (para estimar el tiempo restante). */
  durations: readonly number[];
  /** Pausa si está reproduciendo; si no, reanuda (o vuelve a empezar si había terminado). */
  toggle: () => void;
  /**
   * Salta a la palabra que devuelva `target` a partir de la actual. Si estaba leyendo,
   * sigue leyendo desde ahí; si estaba en pausa, sigue en pausa.
   */
  seekWith: (target: (currentIndex: number) => number) => void;
}

/**
 * Conecta el reproductor de core/ con Preact. Cada vez que llega un texto nuevo
 * crea un reproductor y empieza a leer; al salir (tokens = null) lo para.
 * Si `resumeAt` > 0, en vez de empezar a leer se queda en pausa en esa palabra
 * (para continuar un documento donde se dejó).
 * Si `stopAtFormulas`, la lectura se detiene sola en cada fórmula hasta que se reanude.
 * Cambiar la velocidad o ese modo no reinicia la lectura.
 */
export function usePlayer(
  tokens: Token[] | null,
  wpm: number,
  resumeAt = 0,
  stopAtFormulas = false,
): PlayerState {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [stopped, setStopped] = useState(false);
  const playerRef = useRef<Player | null>(null);

  // El reproductor consulta las duraciones a través de esta ref, así que se pueden
  // recalcular (al cambiar la velocidad) sin tener que crear otro reproductor.
  const durations = useMemo(
    () => (tokens ? tokens.map((token) => tokenDurationMs(token, wpm)) : []),
    [tokens, wpm],
  );
  const durationsRef = useRef(durations);
  durationsRef.current = durations;
  // Igual con el modo de fórmulas: se puede cambiar sin crear otro reproductor.
  const stopAtFormulasRef = useRef(stopAtFormulas);
  stopAtFormulasRef.current = stopAtFormulas;

  // useLayoutEffect: arranca antes de pintar, para que al abrir el lector no se vea
  // ni un instante el estado "en pausa".
  useLayoutEffect(() => {
    if (!tokens || tokens.length === 0) return;

    const player = createPlayer({
      length: tokens.length,
      durationMs: (i) => durationsRef.current[i] ?? 0,
      onWord: setIndex,
      onEnd: () => {
        setPlaying(false);
        setEnded(true);
      },
      stopAt: (i) => stopAtFormulasRef.current && tokens[i]?.formula !== undefined,
      onStop: () => {
        setPlaying(false);
        setStopped(true);
      },
    });
    playerRef.current = player;
    setIndex(0);
    setEnded(false);
    setStopped(false);
    if (resumeAt > 0) {
      player.seek(resumeAt);
      setPlaying(false);
    } else {
      player.play();
      setPlaying(true);
    }

    return () => {
      player.pause();
      playerRef.current = null;
      setPlaying(false);
      // Que el siguiente texto no herede ni un instante la posición de este.
      setIndex(0);
      setEnded(false);
      setStopped(false);
    };
    // resumeAt se fija a la vez que tokens (al pulsar Leer), así que basta con depender de tokens.
  }, [tokens]);

  const toggle = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (player.isPlaying()) {
      player.pause();
    } else {
      // Antes de play(): si estaba detenida en la última palabra, play() termina el texto
      // al momento y onEnd vuelve a marcar el fin.
      setEnded(false);
      player.play();
    }
    setPlaying(player.isPlaying());
    setStopped(player.isStopped());
  }, []);

  // Lee el índice del propio reproductor (no del estado) para no usar un valor desfasado.
  const seekWith = useCallback((target: (currentIndex: number) => number) => {
    const player = playerRef.current;
    if (!player) return;
    player.seek(target(player.index()));
    setEnded(false);
    setStopped(false);
  }, []);

  return { index, playing, ended, stopped, durations, toggle, seekWith };
}
