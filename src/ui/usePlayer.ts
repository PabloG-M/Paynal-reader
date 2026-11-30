import { useCallback, useEffect, useRef, useState } from 'preact/hooks';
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
 */
export function usePlayer(tokens: Token[] | null, wpm: number): PlayerState {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const playerRef = useRef<Player | null>(null);

  useEffect(() => {
    if (!tokens || tokens.length === 0) return;

    // Se calculan todas de una vez: así un WPM inválido falla aquí y no a mitad de la lectura.
    const durations = tokens.map((token) => tokenDurationMs(token, wpm));
    const player = createPlayer({
      length: tokens.length,
      durationMs: (i) => durations[i] ?? 0,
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
  }, [tokens, wpm]);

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
