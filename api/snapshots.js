/* Version snapshots de propuestas.
 * GET  /api/snapshots?id={proposalId}           → lista snapshots del índice [{key, name, ts}]
 * GET  /api/snapshots?id={proposalId}&key={k}   → datos completos de un snapshot
 * POST /api/snapshots?id={proposalId}            → guarda snapshot { name, snapshot }
 * DELETE /api/snapshots?id={proposalId}&key={k} → borra snapshot del índice
 *
 * KV keys (via settings namespace):
 *   snapshot_idx:{proposalId}      → array de {key, name, ts}  (max 10, desc)
 *   snapshot:{proposalId}:{ts}     → objeto completo del proposal (datos del snapshot)
 */

import { jsonResponse, errorResponse, readBody } from './_lib/llm.js';
import { getSetting, saveSettingTracked } from './_lib/kv.js';
import { checkLimit, tooManyRequests } from './_lib/ratelimit.js';
import { requireAuth } from './_lib/auth.js';

const MAX_SNAPSHOTS = 10;

function indexKey(id) {
  return `snapshot_idx:${id}`;
}
function dataKey(id, ts) {
  return `snapshot:${id}:${ts}`;
}

async function getIndex(id) {
  return (await getSetting(indexKey(id))) || [];
}

export default async function handler(req, res) {
  try {
    const limit = await checkLimit(req, 'crud');
    if (!limit.success) return tooManyRequests(res, limit);

    const auth = await requireAuth(req, res);
    if (!auth) return;

    const id = req.query?.id;
    if (!id) return errorResponse(res, 400, 'Falta el parámetro `id` de la propuesta.');

    const snapshotKey = req.query?.key;

    // ── GET ───────────────────────────────────────────────────────
    if (req.method === 'GET') {
      if (snapshotKey) {
        // Devolver datos completos de un snapshot específico (para restaurar)
        const data = await getSetting(snapshotKey);
        if (!data) return errorResponse(res, 404, 'Snapshot no encontrado.');
        return jsonResponse(res, 200, { ok: true, data });
      }
      // Listar índice (sin datos completos)
      const idx = await getIndex(id);
      return jsonResponse(res, 200, { ok: true, snapshots: idx });
    }

    // ── POST: guardar nuevo snapshot ──────────────────────────────
    if (req.method === 'POST') {
      const body = await readBody(req);
      const { name, snapshot } = body || {};
      if (!name || !snapshot) return errorResponse(res, 400, 'Faltan campos: name y snapshot.');

      const ts = Date.now();
      const key = dataKey(id, ts);
      const entry = { key, name, ts };

      // Guardar datos del snapshot en KV
      await saveSettingTracked(key, snapshot);

      // Actualizar índice (insertar al inicio, max 10)
      let idx = await getIndex(id);
      idx.unshift(entry);
      idx = idx.slice(0, MAX_SNAPSHOTS);
      await saveSettingTracked(indexKey(id), idx);

      return jsonResponse(res, 200, { ok: true, entry });
    }

    // ── DELETE: borrar snapshot del índice ────────────────────────
    if (req.method === 'DELETE') {
      if (!snapshotKey) return errorResponse(res, 400, 'Falta el parámetro `key`.');
      let idx = await getIndex(id);
      idx = idx.filter((e) => e.key !== snapshotKey);
      await saveSettingTracked(indexKey(id), idx);
      return jsonResponse(res, 200, { ok: true });
    }

    return errorResponse(res, 405, 'Method not allowed');
  } catch (e) {
    console.error('[api/snapshots] error:', e);
    return errorResponse(res, 500, e.message || 'Error inesperado', String(e));
  }
}
