import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC compile les décorateurs NestJS/TypeORM (emitDecoratorMetadata) comme tsc.
export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    globals: false,
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // lcovonly : pas de rapport HTML dans le dépôt, que Sonar analyserait
      reporter: ['text', 'lcovonly'],
    },
  },
});
