import { describe, expect, it } from 'vitest';
import { classifySwipe } from '../src/core/gesture.ts';

describe('classifySwipe', () => {
  it('reconoce deslizamientos horizontales a cada lado', () => {
    expect(classifySwipe(120, 10, 200)).toBe('right');
    expect(classifySwipe(-120, -10, 200)).toBe('left');
  });

  it('ignora movimientos cortos (un toque con algo de temblor)', () => {
    expect(classifySwipe(49, 0, 100)).toBeNull();
    expect(classifySwipe(50, 0, 100)).toBe('right');
  });

  it('ignora movimientos lentos', () => {
    expect(classifySwipe(200, 0, 601)).toBeNull();
    expect(classifySwipe(200, 0, 600)).toBe('right');
  });

  it('ignora movimientos sobre todo verticales o en diagonal', () => {
    expect(classifySwipe(60, 100, 200)).toBeNull();
    expect(classifySwipe(100, 80, 200)).toBeNull();
    expect(classifySwipe(150, 100, 200)).toBe('right');
  });
});
