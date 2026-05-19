/* GET  /api/settings              → lee todas las settings (o filtra ?prefix=...)
 * GET  /api/settings?key=voice    → lee una key específica
 * PUT  /api/settings              → upsert { key, value }
 *
 * Keys conocidas:
 *  - voice           : { voiceLine, banned, rules }
 *  - entities        : { chile: {...}, mexico: {...} }
 *  - fx_overrides    : { CLP: 0.00115, MXN: 0.058, ... }
 *  - views:{userName}: array de saved views custom
 */

import { jsonResponse, errorResponse, readBody, invalidateVoiceCache } from './_lib/llm.js';
import { getSetting, saveSettingTracked, getAllSettings } from './_lib/kv.js';
import { checkLimit, tooManyRequests } from './_lib/ratelimit.js';
import { requireAuth } from './_lib/auth.js';

export default async function handler(req, res) {
  try {
    const limit = await checkLimit(req, 'crud');
    if (!limit.success) return tooManyRequests(res, limit);

    const auth = await requireAuth(req, res);
    if (!auth) return;

    if (req.method === 'GET') {
      const key = req.query?.key;
      const prefix = req.query?.prefix;
      if (key) {
        const value = await getSetting(key, null);
        return jsonResponse(res, 200, { ok: true, key, value });
      }
      const all = await getAllSettings(prefix || '');
      return jsonResponse(res, 200, { ok: true, settings: all });
    }

    if (req.method === 'PUT' || req.method === 'POST') {
      const body = await readBody(req);
      const { key, value } = body || {};
      if (!key || typeof key !== 'string') {
        return errorResponse(res, 400, 'Falta `key` en el body.');
      }
      const saved = await saveSettingTracked(key, value);
      // F1.7: si tocaron voice rules, tirar el cache para que la próxima call AI lo
      // releea en lugar de servir el viejo.
      if (key === 'voice') invalidateVoiceCache();
      return jsonResponse(res, 200, { ok: true, key, value: saved });
    }

    return errorResponse(res, 405, 'Method not allowed');
  } catch (e) {
    console.error('[api/settings] error:', e);
    return errorResponse(res, 500, e.message || 'Error inesperado', String(e));
  }
}
