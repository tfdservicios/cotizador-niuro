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

// ============================================================
// Settings KV (key-value genérico, namespace `settings:`)
// Para voz/tono, razones sociales, FX overrides, saved views
// ============================================================
const settingKey = (key) => `settings:${key}`;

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
  // Helper: lee todas las settings con prefijo opcional (ej. 'views:').
  // En _mem es directo. En KV no hay SCAN simple desde @vercel/kv, así que
  // mantenemos una key 'settings:index' con la lista de claves usadas.
  if (_kv) {
    const idx = (await _kv.get('settings:index')) || [];
    const filtered = idx.filter((k) => !prefix || k.startsWith(prefix));
    if (!filtered.length) return {};
    const values = await _kv.mget(...filtered.map(settingKey));
    const out = {};
    filtered.forEach((k, i) => { if (values[i] != null) out[k] = values[i]; });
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

// Mantén el índice de settings al guardar (para getAllSettings en KV mode)
const _origSaveSetting = saveSetting;
export async function saveSettingTracked(key, value) {
  const saved = await _origSaveSetting(key, value);
  if (_kv) {
    const idx = (await _kv.get('settings:index')) || [];
    if (!idx.includes(key)) {
      idx.push(key);
      await _kv.set('settings:index', idx);
    }
  }
  return saved;
}
