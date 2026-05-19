/* Helpers de Vercel KV para propuestas compartidas.
 *
 * Storage model:
 *  - key `proposal:${id}`     · JSON serializado de la propuesta
 *  - key `proposals:idx`      · SORTED SET con todos los IDs (score = updatedAt epoch ms)
 *
 * Antes de F1.5 usábamos un array global en `proposals:index` con Read-Modify-Write
 * sin lock → race condition (P0-2). Dos saves simultáneos podían dejar una propuesta
 * en KV pero fuera del índice (fantasma) o sobreescribir el orden.
 *
 * Sorted sets resuelven esto: ZADD es atómico, ZRANGE/ZREM son atómicos. No hay R-M-W.
 *
 * Migración: si el key legacy `proposals:index` (array string) existe y `proposals:idx`
 * está vacío, hacemos migración lazy en la primera llamada a listProposals/saveProposal.
 *
 * Fallback en memoria: si las env vars de KV no están seteadas (dev local sin
 * `vercel dev` con linked project, o preview deploy sin KV), usamos un Map en memoria
 * que sobrevive solo durante el cold-start. Producción real con KV nunca lo activa.
 */

import { randomUUID } from 'node:crypto';

const HAS_KV = !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);

let _kv = null;
if (HAS_KV) {
  // Import dinámico para no romper si la dep no está instalada (preview sin KV)
  try {
    const mod = await import('@vercel/kv');
    _kv = mod.kv;
  } catch (e) {
    console.warn('[kv] @vercel/kv no disponible:', e.message);
  }
}

// Fallback in-memory store (cold-start ephemeral). _memIndex es Map<id, score>.
const _mem = new Map();
const _memIndex = new Map();

// Nuevos keys (sorted sets).
const PROPOSALS_IDX = 'proposals:idx';
const SETTINGS_IDX = 'settings:idx';

// Keys legacy (array) — solo se leen para migración lazy.
const LEGACY_PROPOSALS_INDEX = 'proposals:index';
const LEGACY_SETTINGS_INDEX = 'settings:index';

const proposalKey = (id) => `proposal:${id}`;
const settingKey = (key) => `settings:${key}`;

export function isKvConfigured() {
  return !!_kv;
}

// ============================================================
// Migración lazy: array legacy → sorted set
// ============================================================
let _proposalsMigrated = false;
let _settingsMigrated = false;

async function migrateProposalsIndex() {
  if (_proposalsMigrated || !_kv) return;
  _proposalsMigrated = true; // optimistic — si falla, se reintenta en la siguiente cold start
  try {
    const exists = await _kv.zcard(PROPOSALS_IDX).catch(() => 0);
    if (exists && exists > 0) return; // ya migrado o ya en uso
    const legacy = await _kv.get(LEGACY_PROPOSALS_INDEX).catch(() => null);
    if (!Array.isArray(legacy) || legacy.length === 0) return;
    // Score = (now - posición) para preservar orden (el primero del array = más reciente)
    const now = Date.now();
    const ops = legacy.map((id, i) => _kv.zadd(PROPOSALS_IDX, { score: now - i, member: id }));
    await Promise.all(ops);
    // Borramos el legacy para liberar memoria y evitar lecturas confusas.
    await _kv.del(LEGACY_PROPOSALS_INDEX).catch(() => {});
    console.warn(`[kv] migración proposals:index → proposals:idx OK (${legacy.length} IDs)`);
  } catch (e) {
    _proposalsMigrated = false; // reintenta la próxima vez
    console.warn('[kv] migración proposals falló:', e.message);
  }
}

async function migrateSettingsIndex() {
  if (_settingsMigrated || !_kv) return;
  _settingsMigrated = true;
  try {
    const exists = await _kv.zcard(SETTINGS_IDX).catch(() => 0);
    if (exists && exists > 0) return;
    const legacy = await _kv.get(LEGACY_SETTINGS_INDEX).catch(() => null);
    if (!Array.isArray(legacy) || legacy.length === 0) return;
    const now = Date.now();
    const ops = legacy.map((k, i) => _kv.zadd(SETTINGS_IDX, { score: now + i, member: k }));
    await Promise.all(ops);
    await _kv.del(LEGACY_SETTINGS_INDEX).catch(() => {});
    console.warn(`[kv] migración settings:index → settings:idx OK (${legacy.length} keys)`);
  } catch (e) {
    _settingsMigrated = false;
    console.warn('[kv] migración settings falló:', e.message);
  }
}

// ============================================================
// Proposals
// ============================================================

/**
 * Lista propuestas. F2.2 multitenant scaffold:
 * - Si `opts.orgId` está seteado, filtra solo las que tienen `proposal.orgId === orgId`
 *   o que NO tienen orgId (legacy data del tenant default).
 * - Sin orgId (modo Clerk-disabled o usuario sin org), devuelve TODAS — comportamiento
 *   pre-F2.2 que el frontend espera mientras Clerk no esté activo.
 *
 * Cuando F2.11 active CLERK_REQUIRED y todas las propuestas tengan orgId asignado,
 * podemos endurecer este filtro para excluir las legacy también.
 *
 * @param {object} [opts]
 * @param {string} [opts.orgId] - Filtrar propuestas por organización.
 * @returns {Promise<Proposal[]>}
 */
export async function listProposals(opts = {}) {
  const { orgId } = opts;
  let rows;
  if (_kv) {
    await migrateProposalsIndex();
    // zrange con rev=true → orden por score descendente (más nuevo primero)
    const ids = await _kv.zrange(PROPOSALS_IDX, 0, -1, { rev: true });
    if (!Array.isArray(ids) || !ids.length) return [];
    rows = (await _kv.mget(...ids.map(proposalKey))).filter(Boolean);
  } else {
    // Fallback _mem: orden por score desc
    rows = [..._memIndex.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => _mem.get(id))
      .filter(Boolean);
  }
  if (!orgId) return rows;
  // Multitenant filter: solo orgId match o legacy (sin orgId asignado)
  return rows.filter((p) => !p.orgId || p.orgId === orgId);
}

/**
 * Lee una propuesta. F2.2 multitenant:
 * - Si `opts.orgId` está seteado y la propuesta tiene orgId distinto, devuelve null
 *   (cross-org read se trata como "no existe", no como 403 — evita info leak).
 *
 * @param {string} id
 * @param {object} [opts]
 * @param {string} [opts.orgId]
 */
export async function getProposal(id, opts = {}) {
  if (!id) return null;
  const { orgId } = opts;
  let proposal;
  if (_kv) {
    proposal = (await _kv.get(proposalKey(id))) || null;
  } else {
    proposal = _mem.get(id) || null;
  }
  if (!proposal) return null;
  // Cross-org guard: si user tiene orgId y la propuesta tiene orgId distinto, no la ve.
  // Propuestas legacy (sin orgId) son visibles para todos.
  if (orgId && proposal.orgId && proposal.orgId !== orgId) return null;
  return proposal;
}

/**
 * Guarda una propuesta. F2.2 multitenant:
 * - Si `opts.orgId` está seteado y la propuesta no tiene `orgId`, lo asigna.
 * - Si la propuesta ya tiene `orgId` distinto al de `opts.orgId`, lanza
 *   `ForbiddenOrgError` (caller decide responder 403). Evita que un user de
 *   orgA sobreescriba data de orgB pasando el id en el body.
 *
 * @param {Proposal} proposal
 * @param {object} [opts]
 * @param {string} [opts.orgId] - Org del usuario autenticado.
 */
export async function saveProposal(proposal, opts = {}) {
  if (!proposal || !proposal.id) throw new Error('saveProposal: proposal.id es requerido');
  const { orgId } = opts;

  // F2.2: enforce org boundary cuando existe.
  if (orgId && proposal.orgId && proposal.orgId !== orgId) {
    const err = new Error('Cross-org write rejected');
    err.code = 'forbidden_org';
    throw err;
  }

  const now = new Date().toISOString();
  const enriched = {
    ...proposal,
    // Asigna orgId si user es de una org y la propuesta no la tenía (claim del tenant).
    orgId: proposal.orgId || orgId || null,
    updatedAt: now,
    createdAt: proposal.createdAt || now,
  };
  if (_kv) {
    await migrateProposalsIndex();
    // Operaciones atómicas independientes: set + zadd. zadd con score = epoch ms.
    // Si el id ya existe en el sorted set, zadd actualiza el score (re-ordena al tope).
    await Promise.all([
      _kv.set(proposalKey(enriched.id), enriched),
      _kv.zadd(PROPOSALS_IDX, { score: Date.now(), member: enriched.id }),
    ]);
    return enriched;
  }
  _mem.set(enriched.id, enriched);
  _memIndex.set(enriched.id, Date.now());
  return enriched;
}

/**
 * Borra una propuesta. F2.2 multitenant:
 * - Si `opts.orgId` está seteado, verifica que la propuesta pertenezca a esa org
 *   (o sea legacy sin orgId). Si pertenece a otra, lanza ForbiddenOrgError.
 *
 * @param {string} id
 * @param {object} [opts]
 * @param {string} [opts.orgId]
 */
export async function deleteProposal(id, opts = {}) {
  if (!id) return false;
  const { orgId } = opts;
  if (orgId) {
    // Cargar primero para verificar org boundary
    const existing = await getProposal(id);
    if (existing && existing.orgId && existing.orgId !== orgId) {
      const err = new Error('Cross-org delete rejected');
      err.code = 'forbidden_org';
      throw err;
    }
  }
  if (_kv) {
    await migrateProposalsIndex();
    const [, removed] = await Promise.all([_kv.del(proposalKey(id)), _kv.zrem(PROPOSALS_IDX, id)]);
    return !!removed || true;
  }
  const had = _mem.delete(id);
  _memIndex.delete(id);
  return had;
}

// UUID v4 criptográficamente seguro (reemplaza Math.random anterior — P0-8 del audit).
export function newId() {
  return 'p-' + randomUUID();
}

// ============================================================
// Settings KV (key-value genérico, namespace `settings:`)
// Para voz/tono, razones sociales, FX overrides, saved views, snapshots
// ============================================================

export async function getSetting(key, defaultValue = null) {
  if (!key) return defaultValue;
  if (_kv) {
    const v = await _kv.get(settingKey(key));
    return v == null ? defaultValue : v;
  }
  return _mem.has(settingKey(key)) ? _mem.get(settingKey(key)) : defaultValue;
}

export async function saveSetting(key, value) {
  if (!key) throw new Error('saveSetting: key requerida');
  if (_kv) {
    await _kv.set(settingKey(key), value);
    return value;
  }
  _mem.set(settingKey(key), value);
  return value;
}

export async function getAllSettings(prefix = '') {
  if (_kv) {
    await migrateSettingsIndex();
    // Sorted set ahora es la fuente de verdad del índice.
    const keys = await _kv.zrange(SETTINGS_IDX, 0, -1);
    if (!Array.isArray(keys) || !keys.length) return {};
    const filtered = keys.filter((k) => !prefix || k.startsWith(prefix));
    if (!filtered.length) return {};
    const values = await _kv.mget(...filtered.map(settingKey));
    const out = {};
    filtered.forEach((k, i) => {
      if (values[i] != null) out[k] = values[i];
    });
    return out;
  }
  const out = {};
  for (const [k, v] of _mem.entries()) {
    if (!k.startsWith('settings:')) continue;
    const stripped = k.replace('settings:', '');
    if (!prefix || stripped.startsWith(prefix)) out[stripped] = v;
  }
  return out;
}

// Guarda + agrega al sorted set settings:idx. Atómico-ish (2 ops independientes,
// no Read-Modify-Write como antes).
export async function saveSettingTracked(key, value) {
  if (!key) throw new Error('saveSettingTracked: key requerida');
  if (_kv) {
    await migrateSettingsIndex();
    await Promise.all([
      _kv.set(settingKey(key), value),
      _kv.zadd(SETTINGS_IDX, { score: Date.now(), member: key }),
    ]);
    return value;
  }
  _mem.set(settingKey(key), value);
  return value;
}
