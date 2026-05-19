/* Rate limiting helper · F1.2 del roadmap de auditoría.
 *
 * Estrategia:
 *  - aiLimiter:  10 req/min/IP en endpoints que queman tokens AI (full-generate,
 *                generate, refine, parse, scrape, client-logo).
 *  - crudLimiter: 30 req/min/IP en endpoints CRUD (proposals, settings, snapshots).
 *  - health.js queda SIN limit (monitoring puede pollear sin tope).
 *
 * Lazy-import de @upstash/ratelimit y @vercel/kv para no romper preview deploys
 * sin KV provisionado. Si no hay KV configurado, checkLimit devuelve
 * { success: true, remaining: Infinity } y la app sigue funcionando sin rate limit
 * (mismo patrón que kv.js). En producción real con KV, los limiters se activan.
 *
 * Identidad del caller:
 *  - Header x-forwarded-for (primer IP de la cadena).
 *  - Fallback x-real-ip si Vercel rota cabeceras.
 *  - Fallback 'unknown' (todos los unknown comparten ventana → degradación graciosa).
 */

const HAS_KV = !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);

let _aiLimiter = null;
let _crudLimiter = null;
let _initPromise = null;

async function initLimiters() {
  if (_aiLimiter && _crudLimiter) return;
  if (!HAS_KV) return; // fallback: sin KV no hay rate limit
  if (_initPromise) return _initPromise;

  _initPromise = (async () => {
    try {
      const [{ Ratelimit }, { kv }] = await Promise.all([
        import('@upstash/ratelimit'),
        import('@vercel/kv'),
      ]);
      _aiLimiter = new Ratelimit({
        redis: kv,
        limiter: Ratelimit.slidingWindow(10, '1 m'),
        analytics: true,
        prefix: 'rl:ai',
      });
      _crudLimiter = new Ratelimit({
        redis: kv,
        limiter: Ratelimit.slidingWindow(30, '1 m'),
        analytics: true,
        prefix: 'rl:crud',
      });
    } catch (e) {
      console.warn('[ratelimit] inicialización falló, sigo sin limit:', e.message);
    }
  })();

  return _initPromise;
}

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (xff) return String(xff).split(',')[0].trim();
  const real = req.headers['x-real-ip'];
  if (real) return String(real).trim();
  return 'unknown';
}

/**
 * Check rate limit para una request.
 * @param {object} req - Vercel request object
 * @param {'ai'|'crud'} kind - tipo de endpoint
 * @returns {Promise<{success: boolean, remaining: number, reset: number, ip: string}>}
 */
export async function checkLimit(req, kind) {
  await initLimiters();
  const limiter = kind === 'ai' ? _aiLimiter : _crudLimiter;
  if (!limiter) {
    // Sin KV o falló init → permitimos (degradación graciosa, no rompemos prod)
    return { success: true, remaining: Infinity, reset: 0, ip: getClientIp(req) };
  }
  const ip = getClientIp(req);
  const result = await limiter.limit(ip);
  return { ...result, ip };
}

/**
 * Helper para responder 429 con headers RFC-compliant.
 * Uso típico al top de cada handler:
 *
 *   const limit = await checkLimit(req, 'ai');
 *   if (!limit.success) return tooManyRequests(res, limit);
 */
export function tooManyRequests(res, limit) {
  const retryAfter = Math.max(1, Math.ceil((limit.reset - Date.now()) / 1000));
  res.setHeader('Retry-After', String(retryAfter));
  res.setHeader('X-RateLimit-Remaining', String(limit.remaining));
  res.setHeader('X-RateLimit-Reset', String(limit.reset));
  res.status(429).json({
    error: 'rate_limit_exceeded',
    message: `Demasiadas requests. Esperá ${retryAfter}s.`,
    retryAfter,
  });
}
