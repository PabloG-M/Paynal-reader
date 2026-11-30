import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { createPlayer, type Player } from '../core/player.ts';
import { tokenDurationMs } from '../core/timing.ts';
import type { Token } from '../core/tokenizer.ts';

export interface PlayerState {
  /** Índice de la palabra que se muestra. */
  index: number;
  playing: boolean;
  /** Pausa si está reproduciendo; si no, reanuda (o vuelve a empezar si había terminado). */
  toggle: () => void;
}

/**
 * Conecta el reproductor de core/ con Preact. Cada vez que llega un texto nuevo
 * crea un reproductor y empieza a leer; al salir (tokens = null) lo para.
 * Cambiar la velocidad no reinicia la lectura: la palabra siguiente ya usa la nueva.
 */
export function usePlayer(tokens: Token[] | null, wpm: number): PlayerState {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const playerRef = useRef<Player | null>(null);

  // El reproductor consulta las duraciones a través de esta ref, así que se pueden
  // recalcular (al cambiar la velocidad) sin tener que crear otro reproductor.
  const durations = useMemo(
    () => (tokens ? tokens.map((token) => tokenDurationMs(token, wpm)) : []),
    [tokens, wpm],
  );
  const durationsRef = useRef(durations);
  durationsRef.current = durations;

  useEffect(() => {
    if (!tokens || tokens.length === 0) return;

    const player = createPlayer({
      length: tokens.length,
      durationMs: (i) => durationsRef.current[i] ?? 0,
      onWord: setIndex,
      onEnd: () => setPlaying(false),
    });
    playerRef.current = player;
    setIndex(0);
    player.play();
    setPlaying(true);

    return () => {
      player.pause();
      playerRef.current = null;
      setPlaying(false);
    };
  }, [tokens]);

  const toggle = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    if (player.isPlaying()) {
      player.pause();
    } else {
      player.play();
    }
    setPlaying(player.isPlaying());
  }, []);

  return { index, playing, toggle };
}
