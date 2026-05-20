/* Playwright config · F2.5 del roadmap.
 *
 * Smoke E2E del happy path. Tests verifican que la app:
 *   - Carga el HTML + scripts sin errores de SRI/CSP
 *   - Muestra el sidebar con secciones
 *   - El dashboard renderiza con seeds locales
 *   - NamePrompt aparece para usuarios nuevos
 *   - Tabs de settings funcionan
 *
 * Run local: npm run test:e2e
 * Run en CI: GitHub Actions corre `npm run test:e2e:ci` con previewURL.
 */
import { defineConfig, devices } from '@playwright/test';

// Base URL: por default localhost (http.server) pero acepta E2E_BASE_URL para
// apuntar a Vercel preview en CI.
const baseURL = process.env.E2E_BASE_URL || 'http://localhost:5173';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  // webServer solo en local (no CI con preview externo)
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'python3 -m http.server 5173',
        port: 5173,
        reuseExistingServer: !process.env.CI,
        timeout: 10_000,
      },
});
