import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  define: {
    __BUILD_DATE__: JSON.stringify('2026-12-04T07:00:00Z'),
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    css: false,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // lcovonly : pas de rapport HTML dans le dépôt, que Sonar analyserait
      reporter: ['text', 'lcovonly'],
    },
  },
});
