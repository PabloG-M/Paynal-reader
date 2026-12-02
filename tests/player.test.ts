import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createPlayer, type PlayerOptions } from '../src/core/player.ts';

describe('createPlayer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Crea un reproductor con 200 ms por palabra que registra las palabras mostradas. */
  const setup = (overrides: Partial<PlayerOptions> = {}) => {
    const shown: number[] = [];
    const onEnd = vi.fn();
    const player = createPlayer({
      length: 4,
      durationMs: () => 200,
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

  it('avanza una palabra cuando pasa su duración', () => {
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

  it('muestra cada palabra el tiempo que le corresponde', () => {
    const durations = [100, 500, 50, 300];
    const { player, shown, onEnd } = setup({ durationMs: (i) => durations[i] ?? 0 });
    player.play();

    vi.advanceTimersByTime(100);
    expect(shown).toEqual([1]);
    vi.advanceTimersByTime(499);
    expect(shown).toEqual([1]);
    vi.advanceTimersByTime(1);
    expect(shown).toEqual([1, 2]);
    vi.advanceTimersByTime(50);
    expect(shown).toEqual([1, 2, 3]);
    vi.advanceTimersByTime(299);
    expect(onEnd).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  describe('parar en ciertas palabras (stopAt)', () => {
    /** Texto de 6 palabras que se detiene en la 2 y en la 5 (la última). */
    const setupStops = () => {
      const onStop = vi.fn();
      const result = setup({ length: 6, stopAt: (i) => i === 2 || i === 5, onStop });
      return { ...result, onStop };
    };

    it('se detiene al llegar y avisa', () => {
      const { player, shown, onStop } = setupStops();
      player.play();
      vi.advanceTimersByTime(400);
      expect(shown).toEqual([1, 2]);
      expect(player.isPlaying()).toBe(false);
      expect(player.isStopped()).toBe(true);
      expect(onStop).toHaveBeenCalledWith(2);

      vi.advanceTimersByTime(5000);
      expect(shown).toEqual([1, 2]);
    });

    it('al reanudar pasa directamente a la palabra siguiente', () => {
      const { player, shown } = setupStops();
      player.play();
      vi.advanceTimersByTime(400);
      player.play();
      expect(shown).toEqual([1, 2, 3]);
      expect(player.isStopped()).toBe(false);
      vi.advanceTimersByTime(200);
      expect(shown).toEqual([1, 2, 3, 4]);
    });

    it('si se detiene en la última palabra, al reanudar termina', () => {
      const { player, shown, onEnd } = setupStops();
      player.play();
      vi.advanceTimersByTime(400); // para en la 2
      player.play();
      vi.advanceTimersByTime(400); // 3 → 4 → para en la 5
      expect(shown).toEqual([1, 2, 3, 4, 5]);
      expect(player.isStopped()).toBe(true);
      player.play();
      expect(onEnd).toHaveBeenCalledTimes(1);
    });

    it('pausar o saltar quita el estado de detenida', () => {
      const { player } = setupStops();
      player.play();
      vi.advanceTimersByTime(400);
      player.pause();
      expect(player.isStopped()).toBe(false);

      player.play(); // reanuda normal: la palabra 2 dura su tiempo
      vi.advanceTimersByTime(400);
      player.seek(0);
      expect(player.isStopped()).toBe(false);
    });

    it('sin stopAt nunca se detiene', () => {
      const { player, shown } = setup({ length: 6 });
      player.play();
      vi.advanceTimersByTime(1000);
      expect(shown).toEqual([1, 2, 3, 4, 5]);
    });
  });
});
