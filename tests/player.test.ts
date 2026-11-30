import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPlayer, wordDurationMs, type PlayerOptions } from '../src/core/player.ts';

describe('wordDurationMs', () => {
  it('reparte un minuto entre las palabras', () => {
    expect(wordDurationMs(300)).toBe(200);
    expect(wordDurationMs(60)).toBe(1000);
    expect(wordDurationMs(1000)).toBe(60);
  });

  it('rechaza velocidades no positivas o no finitas', () => {
    expect(() => wordDurationMs(0)).toThrow(RangeError);
    expect(() => wordDurationMs(-100)).toThrow(RangeError);
    expect(() => wordDurationMs(Number.NaN)).toThrow(RangeError);
    expect(() => wordDurationMs(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe('createPlayer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Crea un reproductor a 300 WPM (200 ms por palabra) que registra las palabras mostradas. */
  const setup = (overrides: Partial<PlayerOptions> = {}) => {
    const shown: number[] = [];
    const onEnd = vi.fn();
    const player = createPlayer({
      length: 4,
      wpm: 300,
      onWord: (i) => shown.push(i),
      onEnd,
      ...overrides,
    });
    return { player, shown, onEnd };
  };

  it('empieza parado en la primera palabra', () => {
    const { player, shown } = setup();
    expect(player.isPlaying()).toBe(false);
    expect(player.index()).toBe(0);
    vi.advanceTimersByTime(1000);
    expect(shown).toEqual([]);
  });

  it('avanza una palabra cada 60000/wpm ms', () => {
    const { player, shown } = setup();
    player.play();

    vi.advanceTimersByTime(199);
    expect(shown).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(shown).toEqual([1]);
    vi.advanceTimersByTime(400);
    expect(shown).toEqual([1, 2, 3]);
    expect(player.index()).toBe(3);
  });

  it('deja la última palabra su tiempo, se para y avisa del final', () => {
    const { player, shown, onEnd } = setup();
    player.play();

    vi.advanceTimersByTime(600); // llega a la última palabra (índice 3)
    expect(onEnd).not.toHaveBeenCalled();
    vi.advanceTimersByTime(200);
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(player.isPlaying()).toBe(false);
    expect(player.index()).toBe(3);

    vi.advanceTimersByTime(1000);
    expect(shown).toEqual([1, 2, 3]);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('pausa y reanuda desde la misma palabra', () => {
    const { player, shown } = setup();
    player.play();
    vi.advanceTimersByTime(200);
    player.pause();
    expect(player.isPlaying()).toBe(false);

    vi.advanceTimersByTime(1000);
    expect(shown).toEqual([1]);

    player.play();
    expect(player.isPlaying()).toBe(true);
    vi.advanceTimersByTime(200);
    expect(shown).toEqual([1, 2]);
  });

  it('play() dos veces no acelera la reproducción', () => {
    const { player, shown } = setup();
    player.play();
    player.play();
    vi.advanceTimersByTime(200);
    expect(shown).toEqual([1]);
  });

  it('al reanudar tras el final vuelve a empezar desde el principio', () => {
    const { player, shown } = setup({ length: 2 });
    player.play();
    vi.advanceTimersByTime(400); // muestra la 1 y termina
    expect(player.isPlaying()).toBe(false);

    player.play();
    expect(player.index()).toBe(0);
    vi.advanceTimersByTime(200);
    expect(shown).toEqual([1, 0, 1]);
  });

  it('seek salta a otra palabra y, si estaba reproduciendo, sigue desde ahí', () => {
    const { player, shown } = setup({ length: 10 });
    player.play();
    vi.advanceTimersByTime(100);
    player.seek(5);
    expect(shown).toEqual([5]);

    // El tiempo de la palabra empieza a contar desde el salto
    vi.advanceTimersByTime(199);
    expect(shown).toEqual([5]);
    vi.advanceTimersByTime(1);
    expect(shown).toEqual([5, 6]);
  });

  it('seek en pausa cambia la palabra sin reanudar', () => {
    const { player, shown } = setup();
    player.seek(2);
    expect(player.index()).toBe(2);
    expect(player.isPlaying()).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(shown).toEqual([2]);
  });

  it('seek ajusta el índice al rango válido', () => {
    const { player } = setup();
    player.seek(-3);
    expect(player.index()).toBe(0);
    player.seek(99);
    expect(player.index()).toBe(3);
  });

  it('con un texto vacío no hace nada', () => {
    const { player, shown, onEnd } = setup({ length: 0 });
    player.play();
    player.seek(2);
    vi.advanceTimersByTime(1000);
    expect(player.isPlaying()).toBe(false);
    expect(shown).toEqual([]);
    expect(onEnd).not.toHaveBeenCalled();
  });

  it('falla al crearse con un WPM inválido', () => {
    expect(() => setup({ wpm: 0 })).toThrow(RangeError);
  });
});
