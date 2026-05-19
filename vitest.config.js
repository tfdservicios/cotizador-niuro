/* Vitest config · F2.4 del roadmap.
 *
 * Coverage objetivo F2: 30% líneas en api/_lib (helpers backend puros).
 * Frontend (JSX) queda para post-F3 cuando haya build step que permita
 * imports ESM normales en lugar de scripts globales en window.
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.{js,mjs}'],
    // Cero red, cero KV real en tests — todo via fallback in-memory
    env: {
      // Vacías para que kv.js use fallback in-memory.
      // Si querés correr contra KV real local: exporta las KV_REST_API_* antes de npm test.
      KV_REST_API_URL: '',
      KV_REST_API_TOKEN: '',
      GROQ_API_KEY: '',
    },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['api/_lib/**/*.js'],
      exclude: ['**/*.test.js', 'node_modules/**'],
      thresholds: {
        // F2 target: 30%. Cuando F3 traiga TS subimos a 70%.
        lines: 30,
        functions: 30,
        branches: 25,
        statements: 30,
      },
    },
  },
});
