/* Smoke E2E · F2.5 del roadmap.
 *
 * Verifica que la app carga y funciones básicas operan en modo legacy (Clerk
 * deshabilitado por placeholder pk).
 *
 * NOTA: el script @clerk/clerk-js desde unpkg falla al inicializar con un
 * placeholder pk (no es base64 válido), lo cual puede tirar errores en console
 * que ensucian los asserts. En estos tests interceptamos la request al script
 * de Clerk y respondemos 404 — la app cae al modo legacy sin ruido, simulando
 * el comportamiento real cuando Clerk no está configurado en Vercel.
 *
 * Tests con Clerk activo (cuando F2.1 esté en prod): otro spec separado con
 * Clerk test mode keys y stub del frontend API.
 */
import { test, expect } from '@playwright/test';

// Bloquea el script de Clerk-js en todos los tests para evitar errores de
// init con placeholder pk. La app es tolerante: `onerror` setea
// __CLERK_LOAD_ERROR__ y NiuroClerk.isEnabled() devuelve false.
test.beforeEach(async ({ page }) => {
  await page.route('**/@clerk/clerk-js**', (route) => route.abort());
});

async function bootApp(page) {
  await page.goto('/');
  await page.waitForFunction(
    () => document.getElementById('root') && document.getElementById('root').children.length > 0,
    { timeout: 20_000 }
  );
}

test.describe('Smoke · app boot', () => {
  test('título de la página es "Cotizador Niuro"', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Cotizador Niuro/i);
  });

  test('React monta el árbol (#root tiene hijos)', async ({ page }) => {
    await bootApp(page);
    const childCount = await page.locator('#root > *').count();
    expect(childCount).toBeGreaterThan(0);
  });

  test('scripts críticos cargan (React production + log.js)', async ({ page }) => {
    const loaded = { react: false, log: false };
    page.on('response', (resp) => {
      const url = resp.url();
      if (url.includes('react.production.min.js') && resp.status() < 400) loaded.react = true;
      if (url.endsWith('/js/log.js') && resp.status() < 400) loaded.log = true;
    });
    await bootApp(page);
    expect(loaded.react).toBe(true);
    expect(loaded.log).toBe(true);
  });

  test('NiuroClerk wrapper expuesto con isEnabled=false (placeholder + script bloqueado)', async ({
    page,
  }) => {
    await bootApp(page);
    const state = await page.evaluate(() => ({
      hasWrapper: !!window.NiuroClerk,
      isEnabled: window.NiuroClerk?.isEnabled?.() ?? null,
    }));
    expect(state.hasWrapper).toBe(true);
    expect(state.isEnabled).toBe(false);
  });

  test('NiuroLog wrapper expuesto', async ({ page }) => {
    await bootApp(page);
    const ok = await page.evaluate(() => typeof window.NiuroLog?.warn === 'function');
    expect(ok).toBe(true);
  });

  test('DOMPurify expuesto en window', async ({ page }) => {
    await bootApp(page);
    await page.waitForFunction(() => typeof window.DOMPurify !== 'undefined', { timeout: 10_000 });
    const ok = await page.evaluate(() => typeof window.DOMPurify?.sanitize === 'function');
    expect(ok).toBe(true);
  });
});

test.describe('Smoke · UI básica con localStorage seed', () => {
  test.beforeEach(async ({ page }) => {
    // Setear nombre ANTES del primer page.goto para que NamePrompt no aparezca
    await page.addInitScript(() => {
      localStorage.setItem('niuro_user_name', 'E2E Test');
    });
  });

  test('texto "dashboard" aparece en la UI', async ({ page }) => {
    await bootApp(page);
    await page.waitForTimeout(1500);
    const html = await page.content();
    expect(html.toLowerCase()).toContain('dashboard');
  });

  test('body tiene contenido visible (no pantalla blanca)', async ({ page }) => {
    await bootApp(page);
    await page.waitForTimeout(1500);
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.length).toBeGreaterThan(50);
  });

  test('no hay errores fatales de JavaScript', async ({ page }) => {
    const fatalErrors = [];
    page.on('pageerror', (err) => fatalErrors.push(err.message));
    await bootApp(page);
    await page.waitForTimeout(1500);
    // Filtrar errores conocidos no-críticos (insights de Vercel sin Analytics activo)
    const real = fatalErrors.filter((e) => !/insights/i.test(e));
    expect(real).toEqual([]);
  });
});

test.describe('Smoke · backend health (solo CI con Vercel preview)', () => {
  test('/api/health responde 200 con shape correcta', async ({ request }) => {
    if (!process.env.E2E_BASE_URL) test.skip();
    const resp = await request.get('/api/health');
    expect(resp.ok()).toBe(true);
    const data = await resp.json();
    expect(data.ok).toBe(true);
    expect(data.checks).toHaveProperty('kv');
    expect(data.checks).toHaveProperty('groq');
  });
});
