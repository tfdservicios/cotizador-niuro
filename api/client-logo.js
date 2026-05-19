/* Buscar logo del cliente en internet automáticamente.
   Estrategia:
   1. Si tenemos website/domain del cliente → usar Clearbit Logo API
   2. Si solo tenemos nombre → derivar domain (nombre.com, nombre.cl, etc.)
   3. Verificar que el logo existe (Clearbit devuelve imagen) antes de usar */

import { jsonResponse, errorResponse, readBody } from './_lib/llm.js';
import { checkLimit, tooManyRequests } from './_lib/ratelimit.js';
import { requireAuth } from './_lib/auth.js';

const CLEARBIT_BASE = 'https://logo.clearbit.com';

// Domains comunes para empresas LATAM
const COMMON_TLDS = ['com', 'cl', 'mx', 'co', 'pe', 'ar', 'io', 'ai', 'app', 'tech'];

function slugify(name) {
  return String(name || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // quitar acentos
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

function extractDomain(input) {
  if (!input) return null;
  const m = String(input).match(/(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/i);
  return m ? m[1].toLowerCase() : null;
}

async function probeLogo(domain) {
  const url = `${CLEARBIT_BASE}/${domain}`;
  try {
    const resp = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    if (resp.ok) {
      const ct = resp.headers.get('content-type') || '';
      if (ct.startsWith('image/')) return url;
    }
  } catch (_) {}
  return null;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return errorResponse(res, 405, 'Method not allowed');
  try {
    const limit = await checkLimit(req, 'ai');
    if (!limit.success) return tooManyRequests(res, limit);

    const auth = await requireAuth(req, res);
    if (!auth) return;

    const { name, website, country } = await readBody(req);
    if (!name && !website) return errorResponse(res, 400, 'Falta name o website');

    // Si vino website explícito, usar ese domain
    let candidates = [];
    if (website) {
      const d = extractDomain(website);
      if (d) candidates.push(d);
    }

    // Derivar domains posibles del nombre
    if (name) {
      const slug = slugify(name);
      if (slug.length >= 2) {
        // País del cliente influye orden de TLD
        let tlds = [...COMMON_TLDS];
        if (country) {
          const c = country.toLowerCase();
          const tldByCountry = {
            chile: 'cl',
            méxico: 'mx',
            mexico: 'mx',
            colombia: 'co',
            perú: 'pe',
            peru: 'pe',
            argentina: 'ar',
            españa: 'es',
            spain: 'es',
            uruguay: 'uy',
            brasil: 'br',
            brazil: 'br',
          };
          const preferred = tldByCountry[c];
          if (preferred)
            tlds = [preferred, 'com', ...tlds.filter((t) => t !== preferred && t !== 'com')];
        }
        for (const tld of tlds) candidates.push(`${slug}.${tld}`);
      }
    }

    // Probar cada candidate hasta encontrar uno que devuelva imagen
    for (const domain of candidates) {
      const logoUrl = await probeLogo(domain);
      if (logoUrl) {
        return jsonResponse(res, 200, { ok: true, logoUrl, domain, candidates });
      }
    }

    return jsonResponse(res, 200, {
      ok: false,
      reason: 'No se encontró logo público para este cliente.',
      candidates,
    });
  } catch (e) {
    console.error('client-logo error:', e);
    return errorResponse(res, 500, e.message || 'Error buscando logo', String(e));
  }
}
