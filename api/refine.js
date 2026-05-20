/* Refine: dado el estado actual de una propuesta + una instrucción del usuario,
   devuelve un patch parcial con SOLO los campos que cambian.
   POST /api/refine
   Body: { proposal: {...}, instruction: "reescribe el contexto enfocado en data" }
   Response: { patch: { ... }, explanation: "..." }
*/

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
import { logEvent } from './_lib/audit.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return errorResponse(res, 405, 'Method not allowed');
  try {
    const limit = await checkLimit(req, 'ai');
    if (!limit.success) return tooManyRequests(res, limit);

    const { proposal, instruction } = await readBody(req);
    if (!proposal || !instruction) {
      return errorResponse(res, 400, 'Faltan campos: proposal e instruction son requeridos.');
    }
    if (typeof instruction !== 'string' || instruction.trim().length < 3) {
      return errorResponse(res, 400, 'La instrucción es demasiado corta.');
    }

    // Enviamos al LLM solo los campos editables (no la transcripción completa — puede ser muy larga)
    const current = {
      mode: proposal.mode,
      client: {
        name: proposal.client?.name,
        industry: proposal.client?.industry,
        country: proposal.client?.country,
      },
      role: proposal.role,
      duration: proposal.duration,
      pricing: proposal.pricing,
      summary: proposal.summary,
      context: proposal.context,
      cards: proposal.cards,
      roadmap: proposal.roadmap,
      risks: proposal.risks,
      team: proposal.team,
    };

    const voiceRules = await getVoiceRules();
    const system = `Eres el editor de propuestas de Niuro. ${voiceRules}

Tu tarea: dado el estado actual de una propuesta comercial y una instrucción del usuario, devuelves SOLO los campos que deben cambiar. Los campos que no cambian NO se incluyen en el patch.

CAMPOS EDITABLES:
- summary: string (resumen ejecutivo, 110-150 palabras, puede incluir <strong> HTML)
- contextParagraph: string (párrafo de contexto del cliente, 40-55 palabras)
- dataPoints: array de strings (5 bullets con labels en <strong>:</strong> + valor)
- objectiveCards: array de {title, body, pill} (4 cards, body 22-30 palabras)
- scopeCards: array de {title, body} (6 cards, body 22-30 palabras)
- governanceCards: array de {title, body, pill} (4 cards, body 22-30 palabras)
- roadmap: array de {period, label, focus, activities, milestone} (4 tramos, 2 activities de 8-14 palabras c/u)
- risks: array de {title, body} (4 cards, body empieza con "Mitigación:")
- team: array de {role, stack, modality, responsibilities} (responsibilities: 4 bullets de 10-18 palabras c/u)

REGLAS CRÍTICAS:
1. Responde SOLO con los campos que cambiaste (patch parcial). Si el usuario pide cambiar el contexto, solo devuelve contextParagraph y/o dataPoints.
2. Mantén SIEMPRE las restricciones de longitud (card.body máx 30 palabras, 2 frases)
3. NUNCA uses: potenciar, robusto, transformador, seamless, sinergias, leverage, empower, crucial, adicionalmente, guion largo (—), soluciones innovadoras
4. Voz Niuro: primera persona plural, tono founder a founder, directo
5. Si pide "completar pendientes", busca en el JSON campos con "Pendiente por confirmar" y reemplázalos con contenido basado en los datos disponibles del proposal (cliente, industria, rol, pricing)
6. Si pide "acortar" o "resumir", reduce longitud manteniendo el mensaje clave
7. Cuando agregues un riesgo, el body debe empezar siempre con "Mitigación:"
8. No incluyas campos con valores null o vacíos en el patch

Devuelve JSON con esta forma EXACTA:
{
  "patch": {
    // SOLO los campos que cambian, mismo formato que el campo original
  },
  "explanation": "una frase corta de máx 15 palabras explicando qué cambiaste (voz Niuro, primera persona plural)"
}`;

    const userPrompt = `PROPUESTA ACTUAL:
${JSON.stringify(current, null, 2)}

INSTRUCCIÓN DEL USUARIO:
"${instruction.trim()}"

Devuelve el patch con SOLO los campos que cambian, respetando los límites de longitud.`;

    const result = await callLLM({
      model: MODEL_DEEP,
      system,
      user: userPrompt,
      maxTokens: 3500,
      responseFormat: 'json',
    });

    // Validate
    if (!result || typeof result.patch !== 'object') {
      return jsonResponse(res, 200, { patch: {}, explanation: 'Sin cambios detectados.' });
    }

    // Post-process: apply same cleanVoice / word limits as full-generate
    function trimWords(text, max) {
      if (!text || typeof text !== 'string') return text;
      const words = text.split(/\s+/);
      if (words.length <= max) return text;
      return (
        words
          .slice(0, max)
          .join(' ')
          .replace(/[,.;:]$/, '') + '.'
      );
    }

    // Mismo set canónico que api/full-generate.js (Carlos Waech, 19 May 2026)
    const replacements = {
      potenciar: 'mejorar',
      potenciamos: 'mejoramos',
      robusto: 'sólido',
      robusta: 'sólida',
      transformador: 'profundo',
      transformadora: 'profunda',
      sinergias: 'alineación',
      sinergia: 'alineación',
      leverage: 'aprovechar',
      empower: 'habilitar',
      empoderar: 'habilitar',
      crucial: 'clave',
      fundamental: 'clave',
      panorama: 'contexto',
      holístico: 'integral',
      holistico: 'integral',
      'soluciones innovadoras': 'soluciones concretas',
      'sin lugar a dudas': 'claramente',
      profundamente: 'mucho',
      seamless: 'fluido',
      adicionalmente: 'además',
      outsourcing: 'ingeniería',
      reclutamiento: 'selección',
      reclutador: 'evaluador',
      reclutadores: 'evaluadores',
    };

    function cleanVoice(text) {
      if (!text || typeof text !== 'string') return text;
      let cleaned = text;
      Object.entries(replacements).forEach(([bad, good]) => {
        const re = new RegExp('\\b' + bad + '\\b', 'gi');
        cleaned = cleaned.replace(re, good);
      });
      cleaned = cleaned.replace(/\s—\s/g, ': ').replace(/—/g, ',');
      return cleaned;
    }

    function cleanObject(obj) {
      if (!obj) return obj;
      if (typeof obj === 'string') return cleanVoice(obj);
      if (Array.isArray(obj)) return obj.map(cleanObject);
      if (typeof obj === 'object') {
        const out = {};
        for (const k of Object.keys(obj)) out[k] = cleanObject(obj[k]);
        return out;
      }
      return obj;
    }

    const patch = cleanObject(result.patch);

    // Apply word limits to card bodies
    ['objectiveCards', 'scopeCards', 'governanceCards', 'risks'].forEach((key) => {
      if (Array.isArray(patch[key])) {
        patch[key] = patch[key].map((c) => ({ ...c, body: trimWords(c.body, 32) }));
      }
    });
    if (patch.summary) patch.summary = trimWords(patch.summary, 160);
    if (patch.contextParagraph) patch.contextParagraph = trimWords(patch.contextParagraph, 65);
    if (Array.isArray(patch.dataPoints)) patch.dataPoints = patch.dataPoints.slice(0, 5);

    // audit log de refinamiento AI
    logEvent(
      {
        action: 'refine',
        entity: 'proposal',
        entityId: proposal.id || null,
        details: {
          instruction: instruction?.slice(0, 200) || null,
          fieldsChanged: Object.keys(patch),
        },
      },
      req
    );

    return jsonResponse(res, 200, {
      patch,
      explanation: cleanVoice(result.explanation || 'Refinamos el contenido según tu instrucción.'),
    });
  } catch (e) {
    console.error('refine error:', e);
    const msg = String(e?.message || e);
    if (/429|rate.?limit/i.test(msg)) {
      return errorResponse(
        res,
        429,
        'Rate limit de Groq. Espera 60 segundos y vuelve a intentar.',
        msg
      );
    }
    return errorResponse(res, 500, e.message || 'Error refinando propuesta', String(e));
  }
}
