/* Tests para api/_lib/audit.js · F2.3 del roadmap.
 *
 * Sin KV real (modo fallback in-memory). Tests verifican:
 *   - logEvent escribe sin lanzar
 *   - listEvents devuelve eventos por orgId / global
 *   - validación de input (action + entity requeridos)
 *   - cap de tamaño (AUDIT_MAX)
 *   - tolerancia a fallos (errores van a console, no throw)
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { logEvent, listEvents } from '../api/_lib/audit.js';

describe('logEvent()', () => {
  it('escribe un evento sin throwear', async () => {
    await expect(
      logEvent({
        userId: 'user_1',
        orgId: 'org_test_log_1',
        action: 'create',
        entity: 'proposal',
        entityId: 'p-test-1',
      })
    ).resolves.toBeUndefined();
  });

  it('valida que action y entity sean requeridos (silencioso)', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await logEvent({ userId: 'user_x' }); // sin action ni entity
    expect(warnSpy).toHaveBeenCalledWith(expect.stringMatching(/event inválido/));
    warnSpy.mockRestore();
  });

  it('acepta evento sin userId ni orgId (modo legacy)', async () => {
    await expect(
      logEvent({ action: 'create', entity: 'proposal', entityId: 'p-legacy-1' })
    ).resolves.toBeUndefined();
  });

  it('extrae IP de req.headers x-forwarded-for', async () => {
    const orgId = 'org_test_ip_' + Date.now();
    await logEvent(
      { userId: 'u1', orgId, action: 'create', entity: 'proposal', entityId: 'p1' },
      { headers: { 'x-forwarded-for': '1.2.3.4, 5.6.7.8', 'user-agent': 'TestAgent/1.0' } }
    );
    const events = await listEvents({ orgId });
    expect(events[0].ip).toBe('1.2.3.4');
    expect(events[0].ua).toBe('TestAgent/1.0');
  });

  it('trunca user-agent a 200 caracteres', async () => {
    const orgId = 'org_test_ua_' + Date.now();
    const longUA = 'A'.repeat(500);
    await logEvent(
      { userId: 'u1', orgId, action: 'update', entity: 'proposal', entityId: 'p2' },
      { headers: { 'user-agent': longUA } }
    );
    const events = await listEvents({ orgId });
    expect(events[0].ua?.length).toBeLessThanOrEqual(200);
  });
});

describe('listEvents()', () => {
  it('devuelve eventos en orden cronológico descendente', async () => {
    const orgId = 'org_test_order_' + Date.now();
    await logEvent({ userId: 'u1', orgId, action: 'create', entity: 'proposal', entityId: 'a' });
    await new Promise((r) => setTimeout(r, 5));
    await logEvent({ userId: 'u1', orgId, action: 'update', entity: 'proposal', entityId: 'a' });
    await new Promise((r) => setTimeout(r, 5));
    await logEvent({ userId: 'u1', orgId, action: 'delete', entity: 'proposal', entityId: 'a' });

    const events = await listEvents({ orgId });
    expect(events.length).toBeGreaterThanOrEqual(3);
    // El más reciente (delete) viene primero
    const ours = events.filter((e) => e.orgId === orgId);
    expect(ours[0].action).toBe('delete');
    expect(ours[1].action).toBe('update');
    expect(ours[2].action).toBe('create');
  });

  it('filtra por orgId', async () => {
    const orgA = 'org_test_filter_A_' + Date.now();
    const orgB = 'org_test_filter_B_' + Date.now();
    await logEvent({
      userId: 'u',
      orgId: orgA,
      action: 'create',
      entity: 'proposal',
      entityId: '1',
    });
    await logEvent({
      userId: 'u',
      orgId: orgB,
      action: 'create',
      entity: 'proposal',
      entityId: '2',
    });

    const onlyA = await listEvents({ orgId: orgA });
    expect(onlyA.every((e) => e.orgId === orgA)).toBe(true);
    expect(onlyA.some((e) => e.entityId === '1')).toBe(true);
    expect(onlyA.some((e) => e.entityId === '2')).toBe(false);
  });

  it('respeta el limit parameter', async () => {
    const orgId = 'org_test_limit_' + Date.now();
    for (let i = 0; i < 10; i++) {
      await logEvent({
        userId: 'u',
        orgId,
        action: 'update',
        entity: 'proposal',
        entityId: 'p' + i,
      });
    }
    const limited = await listEvents({ orgId, limit: 3 });
    expect(limited.length).toBe(3);
  });

  it('orgId null devuelve eventos del bucket global', async () => {
    await logEvent({ action: 'create', entity: 'proposal', entityId: 'global-1' });
    const events = await listEvents();
    // Tiene que existir al menos el que acabamos de crear
    expect(events.some((e) => e.entityId === 'global-1')).toBe(true);
  });
});

describe('Tolerancia a fallos', () => {
  it('logEvent con payload undefined no rompe', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(logEvent(undefined)).resolves.toBeUndefined();
    warnSpy.mockRestore();
  });

  it('logEvent con payload null no rompe', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(logEvent(null)).resolves.toBeUndefined();
    warnSpy.mockRestore();
  });
});
