import { describe, expect, it } from 'vitest';
import { loadLastText, MAX_LAST_TEXT_LENGTH, saveLastText } from '../src/storage/lastText.ts';
import {
  clearPosition,
  loadPosition,
  MAX_POSITIONS,
  savePosition,
} from '../src/storage/positions.ts';
import { loadSettings, saveSettings } from '../src/storage/settings.ts';
import { readJson, writeJson, type KeyValueStore } from '../src/storage/store.ts';

/** Almacenamiento de mentira en memoria, como localStorage. */
class MemoryStore implements KeyValueStore {
  readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

/** Almacenamiento que falla siempre, como un navegador sin permiso o sin espacio. */
const brokenStore: KeyValueStore = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
  removeItem: () => {
    throw new Error('SecurityError');
  },
};

describe('store', () => {
  it('guarda con un prefijo propio y lee lo guardado', () => {
    const store = new MemoryStore();
    expect(writeJson(store, 'x', { a: 1 })).toBe(true);
    expect([...store.data.keys()]).toEqual(['paynal:x']);
    expect(readJson(store, 'x', (v) => v)).toEqual({ a: 1 });
  });

  it('devuelve null si falta, está dañado o no pasa la validación', () => {
    const store = new MemoryStore();
    expect(readJson(store, 'nada', (v) => v)).toBeNull();
    store.setItem('paynal:roto', '{no es json');
    expect(readJson(store, 'roto', (v) => v)).toBeNull();
    writeJson(store, 'num', 5);
    expect(readJson(store, 'num', (v) => (typeof v === 'string' ? v : null))).toBeNull();
  });

  it('no lanza errores si el almacenamiento falla o no existe', () => {
    expect(readJson(brokenStore, 'x', (v) => v)).toBeNull();
    expect(writeJson(brokenStore, 'x', 1)).toBe(false);
    expect(readJson(null, 'x', (v) => v)).toBeNull();
    expect(writeJson(null, 'x', 1)).toBe(false);
  });
});

describe('ajustes', () => {
  it('sin nada guardado, usa los valores por defecto', () => {
    expect(loadSettings(new MemoryStore())).toEqual({ wpm: 300, formulaMode: 'extra' });
  });

  it('recuerda la velocidad y el modo de las fórmulas', () => {
    const store = new MemoryStore();
    saveSettings(store, { wpm: 450, formulaMode: 'stop' });
    expect(loadSettings(store)).toEqual({ wpm: 450, formulaMode: 'stop' });
  });

  it('ajustes guardados por una versión anterior (sin modo de fórmulas) siguen valiendo', () => {
    const store = new MemoryStore();
    writeJson(store, 'settings', { wpm: 450 });
    expect(loadSettings(store)).toEqual({ wpm: 450, formulaMode: 'extra' });
  });

  it('descarta un modo de fórmulas desconocido', () => {
    const store = new MemoryStore();
    writeJson(store, 'settings', { wpm: 300, formulaMode: 'saltar' });
    expect(loadSettings(store).formulaMode).toBe('extra');
  });

  it('corrige una velocidad guardada fuera de rango y descarta valores raros', () => {
    const store = new MemoryStore();
    writeJson(store, 'settings', { wpm: 5000 });
    expect(loadSettings(store).wpm).toBe(1000);
    writeJson(store, 'settings', { wpm: 'rápido' });
    expect(loadSettings(store).wpm).toBe(300);
  });

  it('funciona aunque el almacenamiento falle', () => {
    expect(loadSettings(brokenStore)).toEqual({ wpm: 300, formulaMode: 'extra' });
    expect(() => saveSettings(brokenStore, { wpm: 400, formulaMode: 'stop' })).not.toThrow();
  });
});

describe('posiciones', () => {
  it('recuerda por qué palabra iba cada documento', () => {
    const store = new MemoryStore();
    savePosition(store, 'doc-a', 120, 1000);
    savePosition(store, 'doc-b', 7, 50);
    expect(loadPosition(store, 'doc-a', 1000)).toBe(120);
    expect(loadPosition(store, 'doc-b', 50)).toBe(7);
    expect(loadPosition(store, 'doc-c', 10)).toBeNull();
  });

  it('actualiza la posición de un documento ya guardado', () => {
    const store = new MemoryStore();
    savePosition(store, 'doc', 10, 100);
    savePosition(store, 'doc', 60, 100);
    expect(loadPosition(store, 'doc', 100)).toBe(60);
  });

  it('descarta posiciones que no encajan: otro tamaño, al principio o al final', () => {
    const store = new MemoryStore();
    savePosition(store, 'doc', 10, 100);
    expect(loadPosition(store, 'doc', 99)).toBeNull();
    savePosition(store, 'doc', 0, 100);
    expect(loadPosition(store, 'doc', 100)).toBeNull();
    savePosition(store, 'doc', 100, 100);
    expect(loadPosition(store, 'doc', 100)).toBeNull();
  });

  it(`solo recuerda los ${MAX_POSITIONS} documentos más recientes`, () => {
    const store = new MemoryStore();
    for (let i = 0; i <= MAX_POSITIONS; i += 1) savePosition(store, `doc-${i}`, 5, 10, i);
    expect(loadPosition(store, 'doc-0', 10)).toBeNull(); // el más antiguo, olvidado
    expect(loadPosition(store, 'doc-1', 10)).toBe(5);
    expect(loadPosition(store, `doc-${MAX_POSITIONS}`, 10)).toBe(5);
  });

  it('olvida la posición de un documento', () => {
    const store = new MemoryStore();
    savePosition(store, 'doc', 10, 100);
    savePosition(store, 'otro', 3, 10);
    clearPosition(store, 'doc');
    expect(loadPosition(store, 'doc', 100)).toBeNull();
    expect(loadPosition(store, 'otro', 10)).toBe(3);
  });

  it('ignora entradas dañadas sin perder las buenas', () => {
    const store = new MemoryStore();
    writeJson(store, 'positions', {
      bueno: { index: 4, total: 10, at: 1 },
      malo: { index: 'cuatro', total: 10, at: 1 },
      peor: null,
    });
    expect(loadPosition(store, 'bueno', 10)).toBe(4);
    expect(loadPosition(store, 'malo', 10)).toBeNull();
  });

  it('funciona aunque el almacenamiento falle', () => {
    expect(() => savePosition(brokenStore, 'doc', 1, 10)).not.toThrow();
    expect(loadPosition(brokenStore, 'doc', 10)).toBeNull();
    expect(() => clearPosition(brokenStore, 'doc')).not.toThrow();
  });
});

describe('último texto', () => {
  it('recuerda el último texto', () => {
    const store = new MemoryStore();
    expect(loadLastText(store)).toBe('');
    saveLastText(store, 'Hola, mundo.');
    expect(loadLastText(store)).toBe('Hola, mundo.');
  });

  it('no guarda textos demasiado largos y borra el anterior', () => {
    const store = new MemoryStore();
    saveLastText(store, 'viejo');
    saveLastText(store, 'x'.repeat(MAX_LAST_TEXT_LENGTH + 1));
    expect(loadLastText(store)).toBe('');
  });

  it('funciona aunque el almacenamiento falle', () => {
    expect(() => saveLastText(brokenStore, 'hola')).not.toThrow();
    expect(loadLastText(brokenStore)).toBe('');
  });
});
