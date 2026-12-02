// Reconocimiento de gestos táctiles a partir del movimiento del dedo. Lógica pura, sin DOM.

export type Swipe = 'left' | 'right';

/** Umbrales para considerar que un movimiento es un deslizamiento horizontal. */
export const SWIPE_LIMITS = {
  /** Distancia horizontal mínima, en píxeles. */
  minDistance: 50,
  /** Duración máxima del gesto, en milisegundos. */
  maxDurationMs: 600,
  /** El movimiento horizontal debe ser al menos este número de veces el vertical. */
  minHorizontalRatio: 1.5,
} as const;

/**
 * Clasifica un movimiento del dedo. `dx`/`dy` es el desplazamiento entre que toca
 * y levanta el dedo (dx > 0: hacia la derecha). Devuelve null si no es un deslizamiento.
 */
export function classifySwipe(dx: number, dy: number, durationMs: number): Swipe | null {
  const horizontal = Math.abs(dx);
  if (horizontal < SWIPE_LIMITS.minDistance) return null;
  if (durationMs > SWIPE_LIMITS.maxDurationMs) return null;
  if (horizontal < Math.abs(dy) * SWIPE_LIMITS.minHorizontalRatio) return null;
  return dx > 0 ? 'right' : 'left';
}
