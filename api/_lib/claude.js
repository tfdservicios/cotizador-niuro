import Anthropic from '@anthropic-ai/sdk';

let client = null;

export function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY no configurada en Vercel. Settings → Environment Variables.');
  }
  if (!client) {
    client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  }
  return client;
}

export const NIURO_VOICE = `Voz Niuro (no negociable):
- Primera persona plural: nosotros, nuestro equipo, proponemos.
- Tono founder a founder, cercano, directo. Vulnerable cuando cabe.
- NUNCA uses: guion largo (—), potenciar, robusto, transformador, seamless, sinergias, crucial, llevar al siguiente nivel, adicionalmente, leverage, empower, en resumen, profundamente, sin lugar a dudas, soluciones innovadoras.
- Cards: máximo 35 palabras y 2 frases.
- Si falta un dato, escribe "Pendiente por confirmar". NUNCA inventes datos.`;

export const MODEL_FAST = 'claude-haiku-4-5-20251001';
export const MODEL_DEEP = 'claude-sonnet-4-6';

export async function callClaude({
  model = MODEL_FAST,
  system,
  user,
  maxTokens = 1024,
  responseFormat = 'json',
}) {
  const c = getClient();
  const msg = await c.messages.create({
    model,
    max_tokens: maxTokens,
    system,
    messages: [{ role: 'user', content: user }],
  });
  const text = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
  if (responseFormat === 'json') {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('Respuesta de Claude no contiene JSON parseable.');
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
      try { resolve(JSON.parse(raw)); } catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}
