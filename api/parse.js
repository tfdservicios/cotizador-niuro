import {
  callLLM,
  jsonResponse,
  errorResponse,
  readBody,
  NIURO_VOICE,
  MODEL_FAST,
  MODEL_DEEP,
  getVoiceRules,
} from './_lib/llm.js';
import { checkLimit, tooManyRequests } from './_lib/ratelimit.js';
import { requireAuth } from './_lib/auth.js';

/* Prompts por step. Cada uno explica qué se espera, cómo manejar
   referencias a la transcripción ("está ahí", "ya lo dije") y nunca inventar. */

const STEP_PROMPTS = {
  client_name: `Te están dando el NOMBRE del cliente para una propuesta. Solo el nombre.
- Si parece un nombre real de empresa (corto, sin URLs, sin frases largas, sin "transcripción"/"reunión"), aceptar.
- Si parece malentendido (frase larga, URL, palabras como "transcripción", "no sé"), rechazar y pedir aclaración.
- Si dice "está en la transcripción"/"ahí lo dije"/"míralo en la transcripción" Y hay transcripción en el contexto, busca el nombre del cliente ahí.
Devuelve {"valid": true, "value": "Nombre"} | {"valid": false, "reason": "...", "askAgain": "..."}.`,

  industry: `Te están dando la INDUSTRIA del cliente. Acepta cualquier categoría razonable, normaliza con mayúscula. Si es URL/frase larga/numero, rechaza. Si dice "está en la transcripción", búscala ahí.
Devuelve {"valid": true, "value": "..."} | {"valid": false, ...}.`,

  country: `Te están dando el PAÍS del cliente. Normaliza ("solo chile" → "Chile"). Si dice "está en la transcripción", búscalo ahí. Si no es un país válido, rechaza.
Devuelve {"valid": true, "value": "Chile"} | {"valid": false, ...}.`,

  role: `Te están dando el PERFIL/ROL a buscar.
- Si es texto descriptivo ("Senior Full Stack Developer · Django"), normalizar y aceptar.
- Si es URL (Trabajando.cl, LinkedIn Jobs, Get on Board, Indeed), responder {"valid": false, "isUrl": true, "url": "..."}.
- Si dice "está en la transcripción", buscar el rol/stack en la transcripción y devolver normalizado.
- Si es absurdo, rechazar.
Devuelve {"valid": true, "value": "Rol limpio"} | {"valid": false, "isUrl": bool, "url": "...", "reason": "...", "askAgain": "..."}.`,

  duration: `Te están dando la DURACIÓN del sprint. Normaliza a "X meses". Si dice "está en la transcripción", búscala ahí.
Devuelve {"valid": true, "value": "3 meses", "months": 3} | {"valid": false, ...}.`,

  start_date: `Te están dando una FECHA de inicio. Devuelve ISO YYYY-MM-DD. Si dice "está en la transcripción", búscala ahí.
Devuelve {"valid": true, "value": "2026-04-20"} | {"valid": false, ...}.`,

  pricing_staff: `Te están dando el PRICING mensual para Staff Augmentation. Detecta moneda (CLP/USD/MXN), monto mínimo y máximo (rango), y si dice "sin IVA" o "+ IVA". Acepta formatos chilenos ("4.200.000"), gringos ("4,200"), o sin separador.
- Si el input NO contiene números reconocibles Y NO dice "está en la transcripción", rechaza con askAgain claro. NUNCA inventes montos.
- Si dice "está en la transcripción"/"ahí está"/"búscalo arriba" y hay transcripción, busca pricing/budget/presupuesto/tarifa en la transcripción y extrae moneda + montos. Si no encuentras nada concreto, devuelve {"valid": false, "reason": "no encontré pricing claro en la transcripción", "askAgain": "..."}. NUNCA inventes.
Devuelve {"valid": true, "currency": "CLP", "monthlyMin": 4200000, "monthlyMax": 4500000, "iva": true} | {"valid": false, ...}.`,

  pricing_sprint: `Te están dando el PRICING total para Project Sprint. Detecta moneda y total.
- Si NO contiene números Y NO dice "está en la transcripción", rechaza con askAgain claro. NUNCA inventes.
- Si dice "está en la transcripción", busca el total ahí. Si no encuentras nada concreto, rechaza.
Devuelve {"valid": true, "currency": "USD", "total": 13500, "iva": false} | {"valid": false, ...}.`,

  notes: `Te están dando notas adicionales o diciendo "no". Si dice "no"/"nada"/"ninguna", isEmpty: true.
Devuelve {"valid": true, "value": "...", "isEmpty": bool}.`,

  transcript: `Te están dando una transcripción de reunión, o "sin transcripción". Si tiene contenido sustancial (>40 chars), guardar como transcripción. Si dice "sin", isEmpty: true.
Devuelve {"valid": true, "value": "...", "isEmpty": bool, "preview": "primeros 100 chars"}.`,
};

// Detecta si el user está delegando a la transcripción
const TRANSCRIPT_REF_RE =
  /\b(transcrip(?:c?ion|t)|ah[ií]\s+(?:lo|est[áa])|ya\s+(?:lo|te lo)\s+dije|m[íi]ralo|b[uú]sca(?:lo|la)|en\s+lo\s+que\s+te\s+pas[eé])\b/i;

export default async function handler(req, res) {
  if (req.method !== 'POST') return errorResponse(res, 405, 'Method not allowed');
  try {
    const limit = await checkLimit(req, 'ai');
    if (!limit.success) return tooManyRequests(res, limit);

    const auth = await requireAuth(req, res);
    if (!auth) return;

    const { step, input, context } = await readBody(req);
    if (!step || typeof input !== 'string') return errorResponse(res, 400, 'Faltan step o input');

    const stepPrompt = STEP_PROMPTS[step];
    if (!stepPrompt) return errorResponse(res, 400, `Step desconocido: ${step}`);

    const transcript = (context && context.transcript) || '';
    const isReferenceToTranscript = TRANSCRIPT_REF_RE.test(input);
    // Si el user está delegando a la transcripción y hay transcripción, escala al modelo grande
    // y pasa la transcripción completa para extracción real.
    const useDeepModel = isReferenceToTranscript && transcript.length > 200;

    const ctxForLLM = { ...(context || {}) };
    // No mandes la transcripción siempre — solo cuando el user la referencia (ahorra tokens).
    if (!useDeepModel) delete ctxForLLM.transcript;

    const voiceRules = await getVoiceRules();
    let system = `Eres el cotizador de Niuro recogiendo datos paso a paso. ${voiceRules}

${stepPrompt}

REGLAS DE ORO:
1. NUNCA inventes datos. Si el user no dio info y la transcripción no la tiene, devuelve valid:false con askAgain.
2. Si el user delega a la transcripción ("está ahí", "ya lo dije", "búscalo"), busca específicamente el dato del step actual en la transcripción provista. Si no lo encuentras, di que no lo encontraste y pregunta de nuevo.
3. Sé estricto con el JSON: solo los campos del schema, sin texto adicional.

Contexto actual: ${JSON.stringify(ctxForLLM)}`;

    if (useDeepModel) {
      system += `\n\nTRANSCRIPCIÓN COMPLETA (busca aquí el dato pedido):\n---\n${transcript.slice(0, 12000)}\n---`;
    }

    const result = await callLLM({
      model: useDeepModel ? MODEL_DEEP : MODEL_FAST,
      system,
      user: input,
      maxTokens: useDeepModel ? 600 : 400,
      responseFormat: 'json',
    });

    return jsonResponse(res, 200, result);
  } catch (e) {
    console.error('parse error:', e);
    return errorResponse(res, 500, e.message || 'Error parseando input', String(e));
  }
}
