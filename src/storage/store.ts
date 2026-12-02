// Acceso seguro a un almacenamiento clave-valor (localStorage en el navegador).
// Recibe el almacenamiento como parámetro para poder probarlo sin navegador.
// Nunca lanza errores: si no se puede leer o guardar, la app sigue funcionando sin recordar nada.

/** Lo mínimo de `Storage` que se usa; localStorage lo cumple. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Prefijo de todas las claves, para no chocar con otras apps del mismo dominio. */
const PREFIX = 'paynal:';

/** Lee un JSON y lo valida; si falta, está dañado o no pasa la validación, devuelve null. */
export function readJson<T>(
  store: KeyValueStore | null,
  key: string,
  validate: (value: unknown) => T | null,
): T | null {
  if (!store) return null;
  try {
    const raw = store.getItem(PREFIX + key);
    return raw === null ? null : validate(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Guarda un valor como JSON. Devuelve false si no se pudo (sin espacio, modo incógnito…). */
export function writeJson(store: KeyValueStore | null, key: string, value: unknown): boolean {
  if (!store) return false;
  try {
    store.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKey(store: KeyValueStore | null, key: string): void {
  try {
    store?.removeItem(PREFIX + key);
  } catch {
    // Si no se puede borrar, no pasa nada grave.
  }
}

/** Comprueba que un valor es un objeto normal (no null ni array). */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** localStorage del navegador, o null si no existe o el navegador no deja usarlo. */
export function browserStore(): KeyValueStore | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}
