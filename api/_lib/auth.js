/* Auth helper · F2.1 del roadmap (P0-3 close).
 *
 * Verifica JWTs de Clerk en endpoints serverless. Si CLERK_SECRET_KEY no está
 * configurada en Vercel, el helper queda en modo "legacy" — permite requests
 * sin auth header pero NO retorna userId. Esto permite que el deploy del PR
 * funcione sin tener Clerk activo aún (backward compat con localStorage owner).
 *
 * Para activar auth real en producción:
 *  1. Agregar CLERK_SECRET_KEY (sk_test_... o sk_live_...) en Vercel env vars.
 *  2. Reemplazar __CLERK_PUBLISHABLE_KEY__ en index.html con el pk_test/pk_live.
 *  3. Opcionalmente setear CLERK_REQUIRED=true para rechazar requests sin token
 *     (default: permite, modo gradual).
 *
 * Comportamiento por modo:
 *
 *   sin CLERK_SECRET_KEY:
 *     - getAuth(req) → { userId: null, mode: 'disabled' }
 *     - requireAuth(req, res) → permite, devuelve { userId: null, mode: 'disabled' }
 *
 *   con CLERK_SECRET_KEY pero sin Authorization header:
 *     - getAuth(req) → { userId: null, mode: 'optional' }
 *     - requireAuth(req, res) → 401 si CLERK_REQUIRED=true, sino permite
 *
 *   con CLERK_SECRET_KEY y Authorization header válido:
 *     - getAuth(req) → { userId, orgId, sessionId, mode: 'authenticated' }
 *     - requireAuth(req, res) → permite con full auth context
 *
 *   con CLERK_SECRET_KEY y token inválido / expirado:
 *     - getAuth(req) → { userId: null, mode: 'invalid', error }
 *     - requireAuth(req, res) → 401 siempre
 */

const HAS_CLERK = !!process.env.CLERK_SECRET_KEY;
const CLERK_REQUIRED = process.env.CLERK_REQUIRED === 'true';

let _verifyTokenFn = null;
let _initPromise = null;

async function init() {
  if (_verifyTokenFn || !HAS_CLERK) return;
  if (_initPromise) return _initPromise;
  _initPromise = (async () => {
    try {
      const mod = await import('@clerk/backend');
      _verifyTokenFn = mod.verifyToken;
    } catch (e) {
      console.warn('[auth] @clerk/backend no disponible:', e.message);
    }
  })();
  return _initPromise;
}

function extractBearer(req) {
  const h = req.headers?.authorization || req.headers?.Authorization;
  if (!h) return null;
  const m = String(h).match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}

/**
 * Devuelve contexto de auth de la request. Nunca lanza — devuelve mode='invalid'
 * con el error. Útil para endpoints que quieren leer el userId si está pero
 * permiten requests anónimas (backward compat).
 *
 * @returns {Promise<{userId: string|null, orgId: string|null, sessionId: string|null, mode: 'disabled'|'optional'|'authenticated'|'invalid', error?: string}>}
 */
export async function getAuth(req) {
  if (!HAS_CLERK) {
    return { userId: null, orgId: null, sessionId: null, mode: 'disabled' };
  }
  const token = extractBearer(req);
  if (!token) {
    return { userId: null, orgId: null, sessionId: null, mode: 'optional' };
  }
  await init();
  if (!_verifyTokenFn) {
    return {
      userId: null,
      orgId: null,
      sessionId: null,
      mode: 'invalid',
      error: 'sdk_unavailable',
    };
  }
  try {
    const payload = await _verifyTokenFn(token, { secretKey: process.env.CLERK_SECRET_KEY });
    return {
      userId: payload.sub || null,
      orgId: payload.org_id || null,
      sessionId: payload.sid || null,
      mode: 'authenticated',
    };
  } catch (e) {
    return {
      userId: null,
      orgId: null,
      sessionId: null,
      mode: 'invalid',
      error: e?.message || 'token_verify_failed',
    };
  }
}

/**
 * Variante estricta: rechaza con 401 si:
 *   - El token es inválido/expirado (modo invalid).
 *   - CLERK_REQUIRED=true y no hay token (modo optional).
 *
 * Si Clerk está deshabilitado (sin secret key), siempre permite.
 *
 * @returns {Promise<{userId, orgId, sessionId, mode} | null>} null si ya respondió 401.
 */
export async function requireAuth(req, res) {
  const auth = await getAuth(req);

  if (auth.mode === 'disabled') return auth; // Clerk no activo, modo legacy
  if (auth.mode === 'authenticated') return auth;

  if (auth.mode === 'invalid') {
    res.status(401).json({ error: 'unauthorized', message: 'Token inválido o expirado.' });
    return null;
  }
  if (auth.mode === 'optional' && CLERK_REQUIRED) {
    res.status(401).json({ error: 'unauthorized', message: 'Falta header Authorization.' });
    return null;
  }
  // optional + !CLERK_REQUIRED → permite, sin userId
  return auth;
}

/**
 * Helper para detectar si Clerk está activo (útil para tests + diagnóstico).
 */
export function isClerkConfigured() {
  return HAS_CLERK;
}

/**
 * Si en el futuro queremos asociar requests legacy con el owner string del
 * frontend (proposal.owner = localStorage.niuro_user_name), este helper extrae
 * el header X-Niuro-Owner que api-client.js inyecta cuando no hay Clerk.
 *
 * Es un fallback temporal — se borra cuando F2.11 elimine NamePrompt del todo.
 */
export function getLegacyOwner(req) {
  return req.headers?.['x-niuro-owner'] || null;
}
