/* GET    /api/proposals/:id  → lee una propuesta por ID
 * PUT    /api/proposals/:id  → actualiza/upsert una propuesta
 * DELETE /api/proposals/:id  → borra una propuesta
 */

import { jsonResponse, errorResponse, readBody } from '../_lib/llm.js';
import { getProposal, saveProposal, deleteProposal } from '../_lib/kv.js';
import { checkLimit, tooManyRequests } from '../_lib/ratelimit.js';
import { logEvent } from '../_lib/audit.js';

export default async function handler(req, res) {
  try {
    const limit = await checkLimit(req, 'crud');
    if (!limit.success) return tooManyRequests(res, limit);

    const id = req.query?.id || req.url?.split('/').filter(Boolean).pop();
    if (!id) return errorResponse(res, 400, 'Falta `id` en la URL.');

    if (req.method === 'GET') {
      const proposal = await getProposal(id);
      if (!proposal) return errorResponse(res, 404, 'Propuesta no encontrada.');
      return jsonResponse(res, 200, { ok: true, proposal });
    }

    if (req.method === 'PUT') {
      const body = await readBody(req);
      const proposal = body?.proposal;
      if (!proposal || typeof proposal !== 'object') {
        return errorResponse(res, 400, 'Falta el objeto `proposal` en el body.');
      }
      // Forzar que el id de la URL gane sobre el del body (defensa contra mismatch)
      proposal.id = id;
      const saved = await saveProposal(proposal);
      logEvent(
        {
          action: 'update',
          entity: 'proposal',
          entityId: saved.id,
          details: { status: saved.status, owner: saved.owner || null },
        },
        req
      );
      return jsonResponse(res, 200, { ok: true, proposal: saved });
    }

    if (req.method === 'DELETE') {
      const ok = await deleteProposal(id);
      logEvent(
        {
          action: 'delete',
          entity: 'proposal',
          entityId: id,
        },
        req
      );
      return jsonResponse(res, 200, { ok, deletedId: id });
    }

    return errorResponse(res, 405, 'Method not allowed');
  } catch (e) {
    console.error('[api/proposals/:id] error:', e);
    return errorResponse(res, 500, e.message || 'Error inesperado', String(e));
  }
}
