// Ajustes del usuario que se recuerdan entre visitas.

import { clampWpm, DEFAULT_WPM } from '../core/timing.ts';
import { isRecord, readJson, writeJson, type KeyValueStore } from './store.ts';

/**
 * Qué hacer al llegar a una fórmula:
 * - 'extra': mostrarla más tiempo, según su longitud, y seguir;
 * - 'stop': detener la lectura hasta que se toque la pantalla.
 */
export type FormulaMode = 'extra' | 'stop';

export interface Settings {
  wpm: number;
  formulaMode: FormulaMode;
}

const KEY = 'settings';

export const DEFAULT_SETTINGS: Readonly<Settings> = { wpm: DEFAULT_WPM, formulaMode: 'extra' };

const isFormulaMode = (value: unknown): value is FormulaMode =>
  value === 'extra' || value === 'stop';

/** Ajustes guardados; lo que falte o no sea válido vuelve a su valor por defecto. */
export function loadSettings(store: KeyValueStore | null): Settings {
  const saved = readJson(store, KEY, (value) => (isRecord(value) ? value : null));
  return {
    wpm: typeof saved?.wpm === 'number' ? clampWpm(saved.wpm) : DEFAULT_SETTINGS.wpm,
    formulaMode: isFormulaMode(saved?.formulaMode)
      ? saved.formulaMode
      : DEFAULT_SETTINGS.formulaMode,
  };
}

export function saveSettings(store: KeyValueStore | null, settings: Settings): void {
  writeJson(store, KEY, settings);
}
