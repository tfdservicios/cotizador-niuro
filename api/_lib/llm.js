/* LLM client - Groq (Llama 3.3 70B) via OpenAI-compatible SDK.
   Free tier: ~30 req/min sin tarjeta. API key en console.groq.com */
import OpenAI from 'openai';
import { getSetting } from './kv.js';

let client = null;

export function getClient() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error(
      'GROQ_API_KEY no configurada en Vercel. Settings → Environment Variables. Free key en console.groq.com.'
    );
  }
  if (!client) {
    client = new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }
  return client;
}

// Voz Niuro DEFAULT — usado si KV no tiene settings:voice configurado o como base
// para componer la voz dinámica que viene de Ajustes → Voz y tono.
// IMPORTANTE: este string sigue exportado por backward compat. Los endpoints AI
// deberían preferir `await getVoiceRules()` para tomar lo que Tomás editó en UI.
export const NIURO_VOICE = `Voz Niuro (no negociable):
- Primera persona plural: nosotros, nuestro equipo, proponemos.
- Tono founder a founder, cercano, directo. Vulnerable cuando cabe.
- NUNCA uses: guion largo (—), potenciar, robusto, transformador, seamless, sinergias, crucial, fundamental, panorama, llevar al siguiente nivel, adicionalmente, leverage, empower, en resumen, profundamente, sin lugar a dudas, soluciones innovadoras, outsourcing, reclutamiento, reclutador.
- Cards: máximo 32 palabras y 2 frases.
- Si falta un dato, escribe "Pendiente por confirmar". NUNCA inventes datos.`;

// Cache breve de voice rules para no pegar KV en cada call (5 min, cold-start ephemeral).
// Permite editar en UI y ver el cambio en la siguiente generación (no es real-time).
let _voiceCache = null;
let _voiceCacheTs = 0;
const VOICE_CACHE_MS = 5 * 60 * 1000;

/**
 * Lee voice rules desde KV (settings:voice) y compone el system-prompt snippet.
 * Si no hay nada en KV o falla, devuelve el NIURO_VOICE hardcoded como fallback.
 *
 * Shape esperado en KV settings:voice:
 *   { voiceLine: string, banned: string (csv), rules: string (newline-separated) }
 *
 * Cierra P0-6: antes Settings → Voz y tono mostraba defaults pero los endpoints
 * ignoraban lo editado y usaban el const hardcoded.
 */
export async function getVoiceRules() {
  const now = Date.now();
  if (_voiceCache && now - _voiceCacheTs < VOICE_CACHE_MS) return _voiceCache;
  try {
    const v = await getSetting('voice', null);
    if (v && typeof v === 'object' && (v.voiceLine || v.banned || v.rules)) {
      const parts = ['Voz Niuro (no negociable):'];
      if (v.voiceLine) parts.push(`- ${v.voiceLine}`);
      if (v.banned) parts.push(`- NUNCA uses: ${v.banned}.`);
      if (v.rules) {
        // Rules puede venir como string con saltos de línea + bullets ("•")
        const ruleLines = String(v.rules)
          .split(/\n+/)
          .map((l) => l.trim())
          .filter(Boolean);
        ruleLines.forEach((l) => parts.push(l.startsWith('•') || l.startsWith('-') ? l : `- ${l}`));
      }
      _voiceCache = parts.join('\n');
      _voiceCacheTs = now;
      return _voiceCache;
    }
  } catch (e) {
    console.warn('[llm] getVoiceRules KV read falló, uso default:', e.message);
  }
  _voiceCache = NIURO_VOICE;
  _voiceCacheTs = now;
  return _voiceCache;
}

// Invalida el cache de voz (útil cuando se acaba de guardar nueva voz desde UI).
// El endpoint settings.js puede llamar esto tras un save de la key 'voice'.
export function invalidateVoiceCache() {
  _voiceCache = null;
  _voiceCacheTs = 0;
}

// Modelos disponibles en Groq (free tier)
export const MODEL_FAST = 'llama-3.1-8b-instant'; // ultra rápido para parsing simple
export const MODEL_DEEP = 'llama-3.3-70b-versatile'; // más capaz para generación editorial

export async function callLLM({
  model = MODEL_FAST,
  system,
  user,
  maxTokens = 1024,
  responseFormat = 'json',
}) {
  const c = getClient();
  const resp = await c.chat.completions.create({
    model,
    max_tokens: maxTokens,
    temperature: 0.4,
    response_format: responseFormat === 'json' ? { type: 'json_object' } : undefined,
    messages: [
      {
        role: 'system',
        content:
          system +
          (responseFormat === 'json' ? '\n\nDevuelve SOLO un JSON válido, sin texto extra.' : ''),
      },
      { role: 'user', content: user },
    ],
  });
  const text = resp.choices?.[0]?.message?.content || '';
  if (responseFormat === 'json') {
    // Groq suele devolver JSON limpio cuando se pide json_object, pero por si acaso:
    const trimmed = text.trim();
    try {
      return JSON.parse(trimmed);
    } catch (_) {}
    const match = text.match(/\{[\s\S]*\}/);
    if (!match)
      throw new Error('Respuesta del LLM no contiene JSON parseable: ' + text.slice(0, 200));
    return JSON.parse(match[0]);
  }
  return text;
}

export function jsonResponse(res, status, body) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).send(JSON.stringify(body));
}

export function errorResponse(res, status, message, details) {
  return jsonResponse(res, status, { error: message, details: details || null });
}

export function readBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') return resolve(req.body);
    let raw = '';
    req.on('data', (chunk) => (raw += chunk));
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}
