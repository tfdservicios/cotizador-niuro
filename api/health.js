/* GET /api/health → status del backend (KV configurado, env vars, modelos LLM)
 * Devuelve siempre 200 con `ok: true/false`. El frontend usa esto para el
 * indicador "IA conectada / KV / etc." del sidebar.
 */

import { jsonResponse } from './_lib/llm.js';
import { isKvConfigured, listProposals } from './_lib/kv.js';

export default async function handler(req, res) {
  const checks = {
    kv: false,
    kvLatencyMs: null,
    groq: false,
    timestamp: new Date().toISOString(),
  };

  // KV ping (un listProposals barato)
  if (isKvConfigured()) {
    const t0 = Date.now();
    try {
      await listProposals();
      checks.kv = true;
      checks.kvLatencyMs = Date.now() - t0;
    } catch (e) {
      checks.kv = false;
      checks.kvError = e.message;
    }
  }

  // Groq: solo chequeamos que la env var esté presente (no quemamos un call)
  checks.groq = !!process.env.GROQ_API_KEY;
  checks.models = {
    deep: 'llama-3.3-70b-versatile',
    fast: 'llama-3.1-8b-instant',
    provider: 'Groq',
  };

  const ok = checks.kv && checks.groq;
  return jsonResponse(res, 200, { ok, checks });
}
