/* Audit log · F2.3 del roadmap.
 *
 * Registra eventos de mutación (create/update/delete/generate/refine) para
 * disponer de trail de qué pasó cuándo. Útil para:
 *   - Debug post-incidente ("¿cuándo se borró esta propuesta?")
 *   - Compliance SOC2 (F5.1)
 *   - Dashboard de actividad real (F4.5, reemplaza el derivado de timestamps)
 *
 * Storage en KV: sorted set, bucket por partición opcional (default "global").
 *   Key:     `audit:{partition|global}`
 *   Score:   timestamp epoch ms (orden cronológico desc)
 *   Member:  JSON stringified del evento
 *
 * Cap a 1000 eventos por bucket (configurable via AUDIT_MAX). Cuando se llena,
 * recorta los más viejos. Para retention real long-term, F4.5 va a mover esto
 * a Postgres + cold storage.
 *
 * Tolerancia a fallos: si KV está caído, audit log falla silencioso —
 * NO bloquea la operación principal. Mejor perder un log que perder data.
 */

import { saveSetting, getSetting } from './kv.js';

const HAS_KV = !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
const AUDIT_MAX = parseInt(process.env.AUDIT_MAX || '1000', 10);

let _kv = null;
let _initPromise = null;

async function init() {
  if (_kv || !HAS_KV) return;
  if (_initPromise) return _initPromise;
  _initPromise = (async () => {
    try {
      const mod = await import('@vercel/kv');
      _kv = mod.kv;
    } catch (e) {
      console.warn('[audit] @vercel/kv no disponible:', e.message);
    }
  })();
  return _initPromise;
}

// Fallback in-memory (cold-start ephemeral) cuando no hay KV
const _memLog = [];

function auditKey(orgId) {
  return `audit:${orgId || 'global'}`;
}

/**
 * Registra un evento de auditoría. Nunca lanza — fallos van a console.warn
 * y se sigue normalmente.
 *
 * @param {object} event
 * @param {string|null} [event.userId]  - Identificador opcional del autor (no usado hoy)
 * @param {string|null} [event.orgId]   - Partición opcional (default 'global')
 * @param {string} event.action         - 'create'|'update'|'delete'|'generate'|'refine' etc
 * @param {string} event.entity         - 'proposal'|'settings'|'snapshot' etc
 * @param {string|null} [event.entityId] - ID del recurso afectado
 * @param {object} [event.details]      - payload adicional (status change, fields modificados, etc)
 * @param {object} [req]                 - request (opcional, para IP + user-agent)
 */
export async function logEvent(event, req) {
  if (!event || !event.action || !event.entity) {
    console.warn('[audit] event inválido, falta action o entity');
    return;
  }
  const entry = {
    ts: Date.now(),
    userId: event.userId || null,
    orgId: event.orgId || null,
    action: event.action,
    entity: event.entity,
    entityId: event.entityId || null,
    details: event.details || null,
    ip: req ? req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || null : null,
    ua: req ? req.headers?.['user-agent']?.slice(0, 200) || null : null,
  };
  try {
    await init();
    if (_kv) {
      const key = auditKey(entry.orgId);
      // ZADD con score = ts, member = JSON. ZADD no garantiza uniqueness pero
      // colisión exacta (mismo ts ms + mismo payload) es extremadamente improbable.
      await _kv.zadd(key, { score: entry.ts, member: JSON.stringify(entry) });
      // Cap: si supera AUDIT_MAX, recortar los más viejos (zremrangebyrank low end)
      const count = await _kv.zcard(key).catch(() => 0);
      if (count > AUDIT_MAX) {
        await _kv.zremrangebyrank(key, 0, count - AUDIT_MAX - 1).catch(() => {});
      }
    } else {
      _memLog.push(entry);
      if (_memLog.length > AUDIT_MAX) _memLog.shift();
    }
  } catch (e) {
    // No re-throw — audit log fail no bloquea la operación principal
    console.warn('[audit] logEvent falló:', e.message);
  }
}

/**
 * Lee últimos N eventos para una org (o 'global' si null).
 * Devuelve orden cronológico descendente (más reciente primero).
 *
 * @param {object} [opts]
 * @param {string|null} [opts.orgId='global']
 * @param {number} [opts.limit=100]
 * @returns {Promise<AuditEvent[]>}
 */
export async function listEvents(opts = {}) {
  const orgId = opts.orgId || null;
  const limit = Math.min(opts.limit || 100, AUDIT_MAX);
  try {
    await init();
    if (_kv) {
      const key = auditKey(orgId);
      const raw = await _kv.zrange(key, 0, limit - 1, { rev: true });
      if (!Array.isArray(raw)) return [];
      return raw
        .map((m) => {
          try {
            // @vercel/kv puede devolver objects deserializados o strings
            return typeof m === 'string' ? JSON.parse(m) : m;
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    }
    // Fallback _mem
    return [..._memLog]
      .filter((e) => !orgId || e.orgId === orgId)
      .sort((a, b) => b.ts - a.ts)
      .slice(0, limit);
  } catch (e) {
    console.warn('[audit] listEvents falló:', e.message);
    return [];
  }
}
