import {
  callLLM,
  jsonResponse,
  errorResponse,
  readBody,
  NIURO_VOICE,
  MODEL_FAST,
  getVoiceRules,
} from './_lib/llm.js';
import { checkLimit, tooManyRequests } from './_lib/ratelimit.js';
import { requireAuth } from './_lib/auth.js';

function stripHtml(html) {
  // Remove scripts, styles, and tags. Collapse whitespace.
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<head[\s\S]*?<\/head>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchPage(url) {
  const resp = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (compatible; CotizadorNiuro/1.0; +https://cotizador-niuro.vercel.app)',
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8',
    },
    redirect: 'follow',
  });
  if (!resp.ok) throw new Error(`Sitio respondió ${resp.status}`);
  const html = await resp.text();
  return stripHtml(html).slice(0, 8000); // cap a 8k chars
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return errorResponse(res, 405, 'Method not allowed');
  try {
    const limit = await checkLimit(req, 'ai');
    if (!limit.success) return tooManyRequests(res, limit);

    const auth = await requireAuth(req, res);
    if (!auth) return;

    const { url } = await readBody(req);
    if (!url || !/^https?:\/\//.test(url)) return errorResponse(res, 400, 'URL inválida');

    let pageText;
    try {
      pageText = await fetchPage(url);
    } catch (e) {
      return jsonResponse(res, 200, {
        ok: false,
        reason: 'No pude leer la URL (puede estar bloqueada o requerir login).',
        details: e.message,
      });
    }

    if (!pageText || pageText.length < 200) {
      return jsonResponse(res, 200, {
        ok: false,
        reason: 'La URL devolvió muy poco texto. Probablemente requiere JavaScript o login.',
      });
    }

    const voiceRules = await getVoiceRules();
    const system = `Eres el cotizador de Niuro analizando una vacante laboral pegada como URL. ${voiceRules}

Lee el contenido scraped de la página y extrae datos de la vacante. Si no es claramente una vacante (puede ser una página genérica), retorna ok:false.

Devuelve SOLO JSON con esta forma:
{
  "ok": true,
  "role": "Senior Full Stack Developer",
  "roleNormalized": "Senior Full Stack Developer · Stack principal",
  "stack": ["React", "Node.js", "Postgres"],
  "modality": "Híbrido / Remoto / Presencial",
  "location": "Santiago, Chile",
  "seniority": "Senior",
  "company": "Nombre de la empresa contratante",
  "industry": "Industria detectada (Fintech, Retail, etc.)",
  "summary": "Una frase corta describiendo la vacante (max 30 palabras, voz Niuro)"
}

O si no es vacante:
{"ok": false, "reason": "..."}`;

    const result = await callLLM({
      model: MODEL_FAST,
      system,
      user: `URL: ${url}\n\nContenido:\n${pageText}`,
      maxTokens: 800,
      responseFormat: 'json',
    });

    return jsonResponse(res, 200, result);
  } catch (e) {
    console.error('scrape error:', e);
    return errorResponse(res, 500, e.message || 'Error scrapeando URL', String(e));
  }
}
