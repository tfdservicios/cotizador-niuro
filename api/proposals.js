/* GET  /api/proposals       → lista propuestas (scope por org si Clerk activo)
 * POST /api/proposals       → crea/upsert una propuesta (auto-asigna orgId del user)
 *
 * F2.1: auth con Clerk JWT (requireAuth). Modo gradual — sin CLERK_SECRET_KEY
 * permite todo (legacy).
 *
 * F2.2: multitenant scaffold. Si el usuario tiene `auth.orgId`:
 *   - GET filtra propuestas por su org (más las legacy sin orgId).
 *   - POST auto-asigna orgId al guardar.
 * Sin orgId, comportamiento global (todas las propuestas visibles).
 */

import { jsonResponse, errorResponse, readBody } from './_lib/llm.js';
import { listProposals, saveProposal, newId, isKvConfigured } from './_lib/kv.js';
import { checkLimit, tooManyRequests } from './_lib/ratelimit.js';
import { requireAuth } from './_lib/auth.js';
import { logEvent } from './_lib/audit.js';

export default async function handler(req, res) {
  try {
    const limit = await checkLimit(req, 'crud');
    if (!limit.success) return tooManyRequests(res, limit);

    const auth = await requireAuth(req, res);
    if (!auth) return;

    if (req.method === 'GET') {
      const items = await listProposals({ orgId: auth.orgId });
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
      const isCreate = !proposal.id;
      if (!proposal.id) proposal.id = newId();
      try {
        const saved = await saveProposal(proposal, { orgId: auth.orgId });
        // F2.3: audit log (fire-and-forget, errores van a console.warn)
        logEvent(
          {
            userId: auth.userId,
            orgId: auth.orgId,
            action: isCreate ? 'create' : 'update',
            entity: 'proposal',
            entityId: saved.id,
            details: {
              client: saved.client?.name || null,
              mode: saved.mode,
              status: saved.status,
            },
          },
          req
        );
        return jsonResponse(res, 200, { ok: true, proposal: saved });
      } catch (e) {
        if (e?.code === 'forbidden_org') {
          return errorResponse(res, 403, 'No podés modificar propuestas de otra organización.');
        }
        throw e;
      }
    }

    return errorResponse(res, 405, 'Method not allowed');
  } catch (e) {
    console.error('[api/proposals] error:', e);
    return errorResponse(res, 500, e.message || 'Error inesperado', String(e));
  }
}
