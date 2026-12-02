// Ajustes del usuario que se recuerdan entre visitas.

import { clampWpm, DEFAULT_WPM } from '../core/timing.ts';
import { isRecord, readJson, writeJson, type KeyValueStore } from './store.ts';

export interface Settings {
  wpm: number;
}

const KEY = 'settings';

export const DEFAULT_SETTINGS: Readonly<Settings> = { wpm: DEFAULT_WPM };

/** Ajustes guardados; lo que falte o no sea válido vuelve a su valor por defecto. */
export function loadSettings(store: KeyValueStore | null): Settings {
  const saved = readJson(store, KEY, (value) => (isRecord(value) ? value : null));
  const wpm = typeof saved?.wpm === 'number' ? clampWpm(saved.wpm) : DEFAULT_SETTINGS.wpm;
  return { wpm };
}

export function saveSettings(store: KeyValueStore | null, settings: Settings): void {
  writeJson(store, KEY, settings);
}
