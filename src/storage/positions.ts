// Posición de lectura de cada documento, para continuar donde se dejó.

import { isRecord, readJson, writeJson, type KeyValueStore } from './store.ts';

/** Solo se recuerdan los documentos más recientes, para no llenar el almacenamiento. */
export const MAX_POSITIONS = 50;

const KEY = 'positions';

interface SavedPosition {
  /** Palabra por la que iba. */
  index: number;
  /** Número de palabras del documento (para descartar posiciones que ya no encajan). */
  total: number;
  /** Cuándo se guardó (ms desde 1970), para quedarse con los más recientes. */
  at: number;
}

type Positions = Record<string, SavedPosition>;

const isPosition = (value: unknown): value is SavedPosition =>
  isRecord(value) &&
  Number.isInteger(value.index) &&
  Number.isInteger(value.total) &&
  typeof value.at === 'number';

/** Lee todas las posiciones, descartando las que estén dañadas. */
function loadAll(store: KeyValueStore | null): Positions {
  const raw = readJson(store, KEY, (value) => (isRecord(value) ? value : null)) ?? {};
  return Object.fromEntries(Object.entries(raw).filter(([, value]) => isPosition(value))) as Positions;
}

/**
 * Palabra por la que se iba en un documento, o null si no hay posición guardada,
 * si estaba al principio o si no encaja con el número de palabras actual.
 */
export function loadPosition(
  store: KeyValueStore | null,
  documentId: string,
  total: number,
): number | null {
  const saved = loadAll(store)[documentId];
  if (!saved || saved.total !== total) return null;
  if (saved.index <= 0 || saved.index >= total) return null;
  return saved.index;
}

/** Guarda por qué palabra se va. Si hay demasiados documentos, olvida los más antiguos. */
export function savePosition(
  store: KeyValueStore | null,
  documentId: string,
  index: number,
  total: number,
  now: number = Date.now(),
): void {
  const all = loadAll(store);
  all[documentId] = { index, total, at: now };

  const newest = Object.entries(all)
    .sort(([, a], [, b]) => b.at - a.at)
    .slice(0, MAX_POSITIONS);
  writeJson(store, KEY, Object.fromEntries(newest));
}

/** Olvida la posición de un documento (p. ej. al terminarlo). */
export function clearPosition(store: KeyValueStore | null, documentId: string): void {
  const all = loadAll(store);
  if (!(documentId in all)) return;
  delete all[documentId];
  writeJson(store, KEY, all);
}
