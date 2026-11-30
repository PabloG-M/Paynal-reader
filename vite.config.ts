import { defineConfig } from 'vitest/config';
import preact from '@preact/preset-vite';

export default defineConfig({
  plugins: [preact()],
  test: {
    // La lógica de core/ y parsers/ no toca el DOM, así que basta con el entorno de Node.
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
