/* Helpers de Vercel KV para propuestas compartidas.
 *
 * Pattern:
 *  - key `proposal:${id}`  · JSON serializado de la propuesta
 *  - key `proposals:index` · array con todos los IDs (orden de creación inverso)
 *
 * Fallback en memoria: si las env vars de KV no están seteadas (dev local sin
 * `vercel dev` con linked project, o producción donde nadie aún provisionó KV),
 * usamos un Map en memoria que sobrevive solo en cold-start de la función.
 * Esto permite que la app no truene en preview deploys / runs locales.
 * En producción real con KV provisionado, este fallback nunca se activa.
 */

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

// Fallback in-memory store (cold-start ephemeral)
const _mem = new Map();
const _memIndex = [];

const INDEX_KEY = 'proposals:index';
const proposalKey = (id) => `proposal:${id}`;

export function isKvConfigured() {
  return !!_kv;
}

export async function listProposals() {
  if (_kv) {
    const ids = (await _kv.get(INDEX_KEY)) || [];
    if (!ids.length) return [];
    // mget devuelve array en el mismo orden
    const rows = await _kv.mget(...ids.map(proposalKey));
    return rows.filter(Boolean);
  }
  return _memIndex
    .map((id) => _mem.get(id))
    .filter(Boolean);
}

export async function getProposal(id) {
  if (!id) return null;
  if (_kv) return (await _kv.get(proposalKey(id))) || null;
  return _mem.get(id) || null;
}

export async function saveProposal(proposal) {
  if (!proposal || !proposal.id) throw new Error('saveProposal: proposal.id es requerido');
  const now = new Date().toISOString();
  const enriched = {
    ...proposal,
    updatedAt: now,
    createdAt: proposal.createdAt || now,
  };
  if (_kv) {
    await _kv.set(proposalKey(enriched.id), enriched);
    const ids = (await _kv.get(INDEX_KEY)) || [];
    if (!ids.includes(enriched.id)) {
      ids.unshift(enriched.id);
      await _kv.set(INDEX_KEY, ids);
    }
    return enriched;
  }
  _mem.set(enriched.id, enriched);
  if (!_memIndex.includes(enriched.id)) _memIndex.unshift(enriched.id);
  return enriched;
}

export async function deleteProposal(id) {
  if (!id) return false;
  if (_kv) {
    await _kv.del(proposalKey(id));
    const ids = (await _kv.get(INDEX_KEY)) || [];
    const filtered = ids.filter((x) => x !== id);
    if (filtered.length !== ids.length) await _kv.set(INDEX_KEY, filtered);
    return true;
  }
  const had = _mem.delete(id);
  const idx = _memIndex.indexOf(id);
  if (idx >= 0) _memIndex.splice(idx, 1);
  return had;
}

// UUID v4-ish ligero (no crypto module dependency, suficiente para IDs de propuestas)
export function newId() {
  return 'p-' + Math.random().toString(36).slice(2, 10) + '-' + Date.now().toString(36);
}
