/* Tests para api/_lib/kv.js.
 * Sin KV real: usa el fallback in-memory que se activa cuando KV_REST_API_*
 * no están configuradas (ver vitest.config.js env).
 *
 * Cobertura: newId(), saveProposal, getProposal, listProposals, deleteProposal,
 * getSetting, saveSettingTracked.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import {
  newId,
  isKvConfigured,
  saveProposal,
  getProposal,
  listProposals,
  deleteProposal,
  getSetting,
  saveSetting,
  saveSettingTracked,
  getAllSettings,
} from '../api/_lib/kv.js';

describe('newId()', () => {
  it('devuelve string con prefijo p-', () => {
    const id = newId();
    expect(id).toMatch(/^p-/);
  });

  it('genera UUID v4 después del prefijo', () => {
    const id = newId();
    // p- + UUID v4: 8-4-4-4-12 hex chars
    expect(id).toMatch(/^p-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('no genera colisiones en 1000 llamadas (crypto-secure)', () => {
    const ids = new Set();
    for (let i = 0; i < 1000; i++) ids.add(newId());
    expect(ids.size).toBe(1000);
  });
});

describe('isKvConfigured()', () => {
  it('devuelve false en entorno de test sin KV vars', () => {
    expect(isKvConfigured()).toBe(false);
  });
});

describe('Proposals CRUD (fallback in-memory)', () => {
  // El fallback es módulo-scoped — un Map global. Los tests comparten estado.
  // Cada test usa IDs únicos para evitar colisiones; no podemos resetear el _mem
  // sin reimportar el módulo dinámicamente.

  it('saveProposal devuelve la propuesta con timestamps', async () => {
    const id = newId();
    const saved = await saveProposal({ id, mode: 'staff-aug', client: { name: 'Test A' } });
    expect(saved.id).toBe(id);
    expect(saved.createdAt).toBeTruthy();
    expect(saved.updatedAt).toBeTruthy();
    expect(saved.client.name).toBe('Test A');
  });

  it('saveProposal preserva createdAt en update (caller pasa la propuesta completa)', async () => {
    // El contrato es: caller pasa la propuesta completa (con createdAt original).
    // La lógica de kv.js solo defaultea createdAt al `now` si NO viene en el objeto.
    const id = newId();
    const first = await saveProposal({ id, mode: 'sprint' });
    await new Promise((r) => setTimeout(r, 10));
    // Re-save con createdAt original explícito (como hace el frontend en handleSave)
    const second = await saveProposal({ ...first, summary: 'updated' });
    expect(second.createdAt).toBe(first.createdAt);
    expect(second.updatedAt).not.toBe(first.updatedAt);
    expect(second.summary).toBe('updated');
  });

  it('saveProposal sobreescribe createdAt si caller NO lo trae (defensa documentada)', async () => {
    // Si el frontend olvida hacer spread y solo manda { id, ...patch }, el createdAt
    // se pierde. Este test documenta ese contrato — al menos sabes que tenés que
    // traer la propuesta completa al hacer update.
    const id = newId();
    const first = await saveProposal({ id, mode: 'sprint' });
    await new Promise((r) => setTimeout(r, 10));
    const second = await saveProposal({ id, mode: 'sprint', summary: 'lost createdAt' });
    // createdAt es nuevo porque no vino en el body del re-save
    expect(second.createdAt).not.toBe(first.createdAt);
  });

  it('saveProposal rechaza sin id', async () => {
    await expect(saveProposal({ mode: 'staff-aug' })).rejects.toThrow(/proposal\.id/);
  });

  it('getProposal devuelve la propuesta guardada', async () => {
    const id = newId();
    await saveProposal({ id, mode: 'staff-aug', client: { name: 'Test B' } });
    const fetched = await getProposal(id);
    expect(fetched?.client?.name).toBe('Test B');
  });

  it('getProposal devuelve null para id inexistente', async () => {
    const fetched = await getProposal('p-does-not-exist-' + Math.random());
    expect(fetched).toBeNull();
  });

  it('getProposal devuelve null para id vacío', async () => {
    expect(await getProposal('')).toBeNull();
    expect(await getProposal(null)).toBeNull();
  });

  it('listProposals incluye las propuestas guardadas', async () => {
    const id = newId();
    await saveProposal({ id, mode: 'staff-aug', client: { name: 'list-test' } });
    const list = await listProposals();
    expect(list.some((p) => p.id === id)).toBe(true);
  });

  it('listProposals ordena por score desc (más reciente primero)', async () => {
    const idOlder = newId();
    await saveProposal({ id: idOlder, mode: 'staff-aug' });
    await new Promise((r) => setTimeout(r, 5));
    const idNewer = newId();
    await saveProposal({ id: idNewer, mode: 'staff-aug' });
    const list = await listProposals();
    const idxNewer = list.findIndex((p) => p.id === idNewer);
    const idxOlder = list.findIndex((p) => p.id === idOlder);
    expect(idxNewer).toBeGreaterThanOrEqual(0);
    expect(idxOlder).toBeGreaterThanOrEqual(0);
    expect(idxNewer).toBeLessThan(idxOlder);
  });

  it('deleteProposal devuelve true cuando existe', async () => {
    const id = newId();
    await saveProposal({ id, mode: 'sprint' });
    const removed = await deleteProposal(id);
    expect(removed).toBe(true);
    expect(await getProposal(id)).toBeNull();
  });

  it('deleteProposal devuelve false cuando no existe', async () => {
    const removed = await deleteProposal('p-not-real-' + Math.random());
    expect(removed).toBe(false);
  });

  it('deleteProposal con id vacío devuelve false sin crashear', async () => {
    expect(await deleteProposal('')).toBe(false);
    expect(await deleteProposal(null)).toBe(false);
  });
});

describe('Settings KV (fallback in-memory)', () => {
  it('saveSetting + getSetting roundtrip', async () => {
    await saveSetting('test-key-1', { foo: 'bar' });
    const v = await getSetting('test-key-1');
    expect(v).toEqual({ foo: 'bar' });
  });

  it('getSetting devuelve default cuando no existe', async () => {
    const v = await getSetting('does-not-exist-' + Math.random(), 'fallback');
    expect(v).toBe('fallback');
  });

  it('getSetting con key vacía devuelve default', async () => {
    expect(await getSetting('', 'fb')).toBe('fb');
  });

  it('saveSettingTracked persiste el valor', async () => {
    await saveSettingTracked('test-tracked-1', { x: 1 });
    expect(await getSetting('test-tracked-1')).toEqual({ x: 1 });
  });

  it('getAllSettings con prefix filtra correctamente', async () => {
    await saveSettingTracked('voice', { line: 'a' });
    await saveSettingTracked('entities', { c: 'b' });
    const all = await getAllSettings();
    expect(Object.keys(all)).toContain('voice');
    expect(Object.keys(all)).toContain('entities');
  });
});
