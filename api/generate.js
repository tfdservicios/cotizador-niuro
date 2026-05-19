import {
  callLLM,
  jsonResponse,
  errorResponse,
  readBody,
  NIURO_VOICE,
  MODEL_DEEP,
  getVoiceRules,
} from './_lib/llm.js';
import { checkLimit, tooManyRequests } from './_lib/ratelimit.js';
import { requireAuth } from './_lib/auth.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return errorResponse(res, 405, 'Method not allowed');
  try {
    const limit = await checkLimit(req, 'ai');
    if (!limit.success) return tooManyRequests(res, limit);

    const auth = await requireAuth(req, res);
    if (!auth) return;

    const { proposal } = await readBody(req);
    if (!proposal) return errorResponse(res, 400, 'Falta proposal');

    const isStaff = proposal.mode === 'staff-aug';
    const cardCounts = isStaff
      ? '4 cards de objetivo, 6 cards de scope (30/60/90 días), 4 cards de governance, 4 cards de roadmap (Semanas 1-2 / 3-4 / 5-8 / 9-12), 4 cards de riesgos.'
      : '4 cards de objetivo, 6 cards de entregables, 4 cards de governance, 4 cards de roadmap (por tramos del sprint), 4 cards de riesgos.';

    const voiceRules = await getVoiceRules();
    const system = `Eres el cotizador de Niuro generando contenido editorial de una propuesta comercial. ${voiceRules}

Modo: ${isStaff ? 'Staff Augmentation (perfil mensual renovable)' : 'Project Sprint (consultoría con precio cerrado y hitos de pago)'}.

Generarás: ${cardCounts}

Devuelve SOLO JSON con esta forma exacta (todos los campos obligatorios, máximo 2 frases y 35 palabras por body de card):
{
  "summary": "3-4 líneas para el blue-box del resumen ejecutivo. Voz founder a founder. Empieza con 'Entendemos que [cliente] necesita...'",
  "contextParagraph": "1 párrafo (máx 60 palabras) describiendo el contexto del cliente con foco en negocio, no tech.",
  "dataPoints": [
    "5 bullets con datos clave detectados de la transcripción/notas (industria, stack, retos, urgencia, stakeholders). Si falta dato, escribe 'Pendiente por confirmar'."
  ],
  "objectiveCards": [
    {"title": "...", "body": "...", "pill": "Tag corto en inglés"}
  ],
  "scopeCards": [
    {"title": "...", "body": "..."}
  ],
  "governanceCards": [
    {"title": "...", "body": "...", "pill": "Tag corto"}
  ],
  "roadmap": [
    {"period": "Semanas 1-2", "label": "Onboarding", "focus": "...", "activities": ["...","...","..."], "milestone": "..."}
  ],
  "risks": [
    {"title": "...", "body": "Mitigación: ..."}
  ]
}

NO uses guion largo. NO inventes datos del cliente que no estén en el contexto.`;

    const userPrompt = `Datos de la propuesta:
${JSON.stringify(
  {
    client: proposal.client,
    role: proposal.role,
    duration: proposal.duration,
    pricing: proposal.pricing,
    notes: proposal.notes || '',
    transcript: proposal.transcript || '(sin transcripción)',
  },
  null,
  2
)}

Genera el contenido editorial completo en JSON.`;

    const result = await callLLM({
      model: MODEL_DEEP,
      system,
      user: userPrompt,
      maxTokens: 4096,
      responseFormat: 'json',
    });

    return jsonResponse(res, 200, result);
  } catch (e) {
    console.error('generate error:', e);
    return errorResponse(res, 500, e.message || 'Error generando propuesta', String(e));
  }
}
