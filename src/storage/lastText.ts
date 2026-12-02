// Último texto leído, para encontrarlo en el cuadro al volver a abrir la app.

import { readJson, removeKey, writeJson, type KeyValueStore } from './store.ts';

/** Los textos más largos no se guardan, para no agotar el espacio del navegador. */
export const MAX_LAST_TEXT_LENGTH = 2_000_000;

const KEY = 'lastText';

export function loadLastText(store: KeyValueStore | null): string {
  return readJson(store, KEY, (value) => (typeof value === 'string' ? value : null)) ?? '';
}

/** Guarda el texto; si es demasiado largo, borra el anterior para no restaurar uno viejo. */
export function saveLastText(store: KeyValueStore | null, text: string): void {
  if (text.length > MAX_LAST_TEXT_LENGTH || !writeJson(store, KEY, text)) {
    removeKey(store, KEY);
  }
}
