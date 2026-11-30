import { describe, expect, it } from 'vitest';

// Test provisional para comprobar que Vitest está bien configurado.
// Se eliminará al añadir los tests del tokenizador (tarea 1.1).
describe('smoke', () => {
  it('runs vitest', () => {
    expect(1 + 1).toBe(2);
  });
});
