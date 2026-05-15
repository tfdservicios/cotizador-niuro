import { callClaude, jsonResponse, errorResponse, readBody, NIURO_VOICE, MODEL_FAST } from './_lib/claude.js';

const STEP_PROMPTS = {
  client_name: `El usuario te está dando el NOMBRE del cliente para una propuesta. Solo el nombre. Tu trabajo:
- Si parece un nombre real de empresa (corto, sin URLs, sin frases largas, sin "transcripción"/"transcripcion"/"reunión"), aceptarlo.
- Si parece un malentendido (frase larga, URL, palabras como "transcripción", "no sé", o algo claramente no es un nombre), rechazar y explicar qué se esperaba.

Devuelve JSON: {"valid": true, "value": "Nombre limpio"} o {"valid": false, "reason": "qué pasó", "askAgain": "pregunta corta para reintentar"}.`,

  industry: `El usuario te está dando la INDUSTRIA del cliente. Acepta cualquier categoría razonable (Fintech, Retail, HealthTech, Educación, etc.). Normaliza con mayúscula inicial. Si parece un malentendido (URL, frase larga, números), rechaza.
Devuelve JSON: {"valid": true, "value": "Industria normalizada"} o {"valid": false, "reason": "...", "askAgain": "..."}.`,

  country: `El usuario te está dando el PAÍS del cliente. Acepta nombres de países LATAM o globales. Normaliza ("solo chile" → "Chile"). Si no parece país, rechaza.
Devuelve JSON: {"valid": true, "value": "País"} o {"valid": false, "reason": "...", "askAgain": "..."}.`,

  role: `El usuario te está dando el PERFIL/ROL a buscar. Tu trabajo:
- Si es texto descriptivo del rol (ej: "Senior Full Stack Developer · Django + Flutter"), normalizar y aceptar.
- Si es una URL (de Trabajando.cl, LinkedIn Jobs, Get on Board, Indeed, Computrabajo, etc.), responder con {"valid": false, "isUrl": true, "url": "...", "reason": "URL detectada"} para que el cliente llame a /api/scrape.
- Si es algo absurdo, rechazar.
Devuelve JSON: {"valid": true, "value": "Rol limpio"} o {"valid": false, "isUrl": true|false, "url": "...", "reason": "...", "askAgain": "..."}.`,

  duration: `El usuario te está dando la DURACIÓN del sprint en meses. Acepta variantes ("3 meses", "tres meses", "12 semanas"). Normaliza a "X meses".
Devuelve JSON: {"valid": true, "value": "3 meses", "months": 3} o {"valid": false, "reason": "...", "askAgain": "..."}.`,

  start_date: `El usuario te está dando una FECHA de inicio del sprint. Acepta cualquier formato razonable y devuelve ISO YYYY-MM-DD.
Devuelve JSON: {"valid": true, "value": "2026-04-20"} o {"valid": false, "reason": "...", "askAgain": "..."}.`,

  pricing_staff: `El usuario te está dando el PRICING para staff augmentation (mensual). Detecta moneda (CLP, USD, MXN), monto mínimo y máximo (rango), y si menciona "sin IVA" o "+ IVA". Acepta formatos chilenos con punto miles ("4.200.000"), gringos con coma ("4,200"), o sin separadores.
Devuelve JSON: {"valid": true, "currency": "CLP", "monthlyMin": 4200000, "monthlyMax": 4500000, "iva": true} o {"valid": false, "reason": "...", "askAgain": "..."}.`,

  pricing_sprint: `El usuario te está dando el PRICING para project sprint. Detecta moneda, total, y si menciona estructura de pagos (ej: "20% setup + 3 cuotas").
Devuelve JSON: {"valid": true, "currency": "USD", "total": 13500, "iva": false, "structureHint": "20% setup + 3 cuotas mensuales"} o {"valid": false, "reason": "...", "askAgain": "..."}.`,

  notes: `El usuario está dando notas adicionales o diciendo "no". Si dice "no" o algo similar, aceptar como vacío.
Devuelve JSON: {"valid": true, "value": "...", "isEmpty": true|false}.`,

  transcript: `El usuario está dando una transcripción de reunión, o "sin transcripción". Si tiene contenido sustancial (>40 chars y no dice "sin"), aceptar como transcripción. Si es corta o dice "sin", aceptar como vacío.
Devuelve JSON: {"valid": true, "value": "...", "isEmpty": true|false, "preview": "primeros 100 chars"}.`,
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return errorResponse(res, 405, 'Method not allowed');
  try {
    const { step, input, context } = await readBody(req);
    if (!step || typeof input !== 'string') return errorResponse(res, 400, 'Faltan step o input');

    const stepPrompt = STEP_PROMPTS[step];
    if (!stepPrompt) return errorResponse(res, 400, `Step desconocido: ${step}`);

    const system = `Eres el cotizador de Niuro recogiendo datos paso a paso. ${NIURO_VOICE}

${stepPrompt}

Contexto de la propuesta hasta ahora: ${JSON.stringify(context || {})}

Devuelve SOLO el JSON, sin texto extra.`;

    const result = await callClaude({
      model: MODEL_FAST,
      system,
      user: input,
      maxTokens: 400,
      responseFormat: 'json',
    });

    return jsonResponse(res, 200, result);
  } catch (e) {
    console.error('parse error:', e);
    return errorResponse(res, 500, e.message || 'Error parseando input', String(e));
  }
}
