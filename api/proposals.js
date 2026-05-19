/* GET  /api/proposals       → lista todas las propuestas del equipo
 * POST /api/proposals       → crea una nueva propuesta (genera ID si no viene)
 *
 * No hay auth: link público compartido entre los founders. La identidad del
 * autor viaja en `proposal.owner` (self-declared desde el LocalStorage del
 * frontend, "niuro_user_name").
 */

import { jsonResponse, errorResponse, readBody } from './_lib/llm.js';
import { listProposals, saveProposal, newId, isKvConfigured } from './_lib/kv.js';
import { checkLimit, tooManyRequests } from './_lib/ratelimit.js';
import { requireAuth } from './_lib/auth.js';

export default async function handler(req, res) {
  try {
    const limit = await checkLimit(req, 'crud');
    if (!limit.success) return tooManyRequests(res, limit);

    const auth = await requireAuth(req, res);
    if (!auth) return;

    if (req.method === 'GET') {
      const items = await listProposals();
      return jsonResponse(res, 200, {
        ok: true,
        items,
        count: items.length,
        kv: isKvConfigured(),
      });
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const proposal = body?.proposal;
      if (!proposal || typeof proposal !== 'object') {
        return errorResponse(res, 400, 'Falta el objeto `proposal` en el body.');
      }
      // Si no viene id, generar uno (creación). Si viene, es un upsert.
      if (!proposal.id) proposal.id = newId();
      const saved = await saveProposal(proposal);
      return jsonResponse(res, 200, { ok: true, proposal: saved });
    }

    return errorResponse(res, 405, 'Method not allowed');
  } catch (e) {
    console.error('[api/proposals] error:', e);
    return errorResponse(res, 500, e.message || 'Error inesperado', String(e));
  }
}
