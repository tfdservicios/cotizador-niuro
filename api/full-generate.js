/* Full-generate: recibe transcripción + notas + modo, devuelve la PROPUESTA COMPLETA
   de una sola pasada: datos del cliente + pricing + contenido editorial.
   Equivale al flujo "Genspark": pegas todo, sale propuesta lista.

   Calidad benchmark: propuesta LocalShop hecha a mano. Cards 27-40 palabras,
   summary 150-200 palabras, todo con stakeholders por nombre, stack específico,
   dolor real. Cero generic slop. */

import { callLLM, jsonResponse, errorResponse, readBody, NIURO_VOICE, MODEL_DEEP, MODEL_FAST } from './_lib/llm.js';

// Estimación grosso de tokens: ~4 chars por token en español/inglés mezclado
function estimateTokens(text) {
  return Math.ceil((text || '').length / 4);
}

// Si el contexto del usuario excederá el TPM, comprime con el modelo rápido
// (Llama 3.1 8B Instant, 30k TPM, mucho más espacio). El user no se entera.
async function compressIfNeeded(transcript, notes) {
  const totalTok = estimateTokens(transcript) + estimateTokens(notes);
  // System prompt + JSON output ocupan ~3500 tokens. Free tier es 12k.
  // Dejamos margen: si user > 6000 tokens (~24k chars), comprimir.
  if (totalTok < 6000) return { transcript, notes, compressed: false };

  const compressionSystem = `Eres un asistente que comprime transcripciones de reuniones comerciales manteniendo TODA la información accionable.

Reglas:
- Conserva: nombre del cliente, industria, país, rol/perfil mencionado, stack técnico, pricing/presupuesto/budget mencionado con números exactos, stakeholders por nombre, dolor del cliente, urgencia, próximos pasos.
- Elimina: small talk, repeticiones, divagaciones, transcripción de "ehh", "sí, sí", filler words.
- Output: texto plano denso, en español, en formato narrativo. NO uses bullets ni markdown. Máximo 1500 palabras.
- NO inventes nada. Solo comprime lo que está.`;

  const userInput = `TRANSCRIPCIÓN:\n${transcript}\n\n${notes ? 'NOTAS:\n' + notes : ''}\n\nComprime preservando datos accionables.`;

  const compressed = await callLLM({
    model: MODEL_FAST,
    system: compressionSystem,
    user: userInput,
    maxTokens: 2000,
    responseFormat: 'text',
  });

  return { transcript: compressed, notes: '', compressed: true };
}

// Retry con backoff exponencial si pega rate limit
async function callWithRetry(opts, maxRetries = 2) {
  let lastErr;
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await callLLM(opts);
    } catch (e) {
      lastErr = e;
      const msg = String(e?.message || e);
      const isRateLimit = /429|413|too large|rate.?limit|TPM/i.test(msg);
      if (!isRateLimit || i === maxRetries) throw e;
      // Espera exponencial: 8s, 16s, 32s
      const waitMs = 8000 * Math.pow(2, i);
      console.log(`Rate limit hit (try ${i + 1}/${maxRetries + 1}), waiting ${waitMs}ms...`);
      await new Promise(r => setTimeout(r, waitMs));
    }
  }
  throw lastErr;
}

// Few-shot compacto del benchmark LocalShop. Solo 1-2 muestras por sección
// (suficiente para que el modelo entienda el tono y largo, sin gastar tokens).
const FEW_SHOT_EXAMPLE = `EJEMPLO DE CALIDAD (LocalShop, Staff Aug, Senior Full Stack Developer · Django + Flutter):

summary (130-170 palabras, con <strong> en cliente, rol/stack y objetivo final):
"Entendemos que <strong>LocalShop</strong> necesita incorporar un perfil senior que pueda entrar rápido, integrarse al negocio y hacerse cargo de una parte crítica de la operación: conectar <strong>LocalShop y LocalData</strong> desde una mirada full stack. El dolor no es solo cubrir una vacante difícil; es sumar a alguien que domine <strong>Django, Flutter, Python y SQL</strong>, y además traiga experiencia aplicando IA. Nuestra propuesta acompaña con staff augmentation orientado a velocidad, validación técnica y encaje real, con shortlist en 6 a 10 días y seguimiento activo. <strong>El objetivo es claro: reducir riesgo de contratación, acelerar ejecución y fortalecer el corazón de la operación de data desde el primer mes.</strong>"

contextParagraph (40-60 palabras, foco negocio, <strong> en nombre cliente):
"<strong>LocalShop</strong> opera sobre un modelo donde el software en terreno captura información de inventario y ventas del canal tradicional, y esa data alimenta a LocalData para generar inteligencia de mercado. Este rol no es accesorio: impacta directamente el core business."

dataPoints (5 bullets, label con <strong>:</strong> + valor):
- "<strong>Industria:</strong> tecnología aplicada a retail tradicional y explotación de data para inteligencia comercial."
- "<strong>Stack:</strong> Django, Flutter, Python, SQL y criterio para incorporar IA en procesos de datos."
- "<strong>Retos:</strong> escasez de perfiles senior, presencialidad en Santiago, seniority real para rol crítico."
- "<strong>Urgencia:</strong> tender puente operativo entre LocalShop y LocalData en el corto plazo."
- "<strong>Stakeholders:</strong> Marco y Larissa como sponsors directos. Equipo técnico exacto: Pendiente por confirmar."

objectiveCard ejemplo (30-40 palabras, MENCIONA cliente/stack/dolor):
{"title": "Rol crítico para el core de data", "body": "Nuestro foco es encontrar un perfil que no solo construya software, sino que entienda que la data es el corazón del negocio y que su trabajo impacta directamente la calidad, velocidad y trazabilidad de la información que LocalShop monetiza.", "pill": "Business Critical"}

scopeCard ejemplo (25-40 palabras, ligado al cliente):
{"title": "Optimización del funnel de data con IA (60 días)", "body": "Buscamos que el perfil proponga e implemente mejoras concretas para acelerar limpieza, procesamiento y explotación de datos, incorporando automatización e IA donde tenga sentido de negocio."}

governanceCard ejemplo (25-40 palabras, cita stakeholders):
{"title": "Integración al equipo", "body": "El perfil operará como parte del equipo, con interacción directa con Marco, coordinación con Larissa y alineación con los responsables de negocio, producto y data que participen del día a día.", "pill": "Internal"}

team ejemplo (5 responsabilidades ESPECÍFICAS al cliente, NO genéricas):
{"role": "Senior Full Stack Developer", "stack": "Django · Flutter · Python · SQL · IA aplicada", "modality": "Full-time dedicado · Santiago / Chile", "responsibilities": [
  "Conectar técnicamente LocalShop y LocalData con foco en continuidad operativa.",
  "Desarrollar y mantener funcionalidades full stack sobre componentes críticos.",
  "Optimizar procesos de datos y proponer automatizaciones con IA donde aporten valor real.",
  "Trabajar con criterio de negocio sobre un entorno donde la data define el producto.",
  "Alinear ejecución con stakeholders clave y elevar el estándar técnico del equipo."
]}

riskCard ejemplo (title sin "Riesgo de", body 25-40 palabras empezando con "Mitigación:"):
{"title": "Alcance poco definido", "body": "Mitigación: alineamos prioridades desde el inicio, traducimos el dolor del negocio en foco operativo y hacemos seguimiento continuo para que el perfil no termine absorbido por urgencias desconectadas del objetivo principal."}
`;

export default async function handler(req, res) {
  if (req.method !== 'POST') return errorResponse(res, 405, 'Method not allowed');
  try {
    const { transcript, notes, mode } = await readBody(req);
    if (!transcript || transcript.length < 80) {
      return errorResponse(res, 400, 'Falta la transcripción (mínimo 80 caracteres).');
    }
    if (!mode || !['staff-aug', 'sprint'].includes(mode)) {
      return errorResponse(res, 400, 'Modo inválido (staff-aug | sprint)');
    }

    const isStaff = mode === 'staff-aug';
    const cardCounts = isStaff
      ? '4 cards de objetivo, 6 cards de scope (30/60/90 días), 4 cards de governance, 4 cards de roadmap (Semanas 1-2 / 3-4 / 5-8 / 9-12), 4 cards de riesgos.'
      : '4 cards de objetivo, 6 cards de entregables, 4 cards de governance, 4 cards de roadmap (por tramos del sprint), 4 cards de riesgos.';

    const pricingSchema = isStaff
      ? `"pricing": { "currency": "CLP|USD|MXN", "monthlyMin": <numero o null>, "monthlyMax": <numero o null>, "iva": <true|false> }`
      : `"pricing": { "currency": "CLP|USD|MXN", "total": <numero o null>, "iva": <true|false>, "startDate": "<YYYY-MM-DD o null>" }`;

    const system = `Eres el cotizador de Niuro. Tu trabajo: leer una transcripción de reunión comercial + notas, y devolver una propuesta comercial COMPLETA y de CALIDAD EDITORIAL en JSON. ${NIURO_VOICE}

Modo: ${isStaff ? 'Staff Augmentation (perfil mensual renovable)' : 'Project Sprint (consultoría con precio total cerrado y hitos de pago)'}.

Generarás: ${cardCounts} + datos del cliente + pricing + equipo propuesto.

═══════════════════════════════════════════════
${FEW_SHOT_EXAMPLE}
═══════════════════════════════════════════════

REGLAS DE CALIDAD (obligatorias, comparar contra el ejemplo de LocalShop arriba):

1. **Longitudes mínimas** (NO cortar ahí, target real):
   - summary: 130-170 palabras, 3-4 frases. Estructura: dolor → solución Niuro → cómo lo hacemos → objetivo de negocio. **OBLIGATORIO**: usa <strong>...</strong> en HTML para resaltar (a) nombre del cliente cada vez que aparezca, (b) palabras clave del rol/stack, (c) la frase del objetivo final.
   - contextParagraph: 40-60 palabras, narrativa de negocio (NO tech). Resaltar el nombre del cliente con <strong>.
   - card.body (objective/scope/governance/risks): 25-35 palabras CADA UNA. Si tienes < 20, REESCRIBE con más sustancia.
   - dataPoints: 5 bullets, cada uno 12-22 palabras, con info ESPECÍFICA. Empezar cada uno con un label en <strong>:</strong> (ej: "<strong>Industria:</strong> ...", "<strong>Stack:</strong> ...").
   - team[0].responsibilities: 5 bullets específicos al cliente, NO genéricos.

2. **Especificidad obligatoria**: cada card y cada bullet debe mencionar al menos UNO de:
   - Nombre del cliente
   - Industria del cliente
   - Stack mencionado en la transcripción
   - Stakeholder por nombre (Marco, Larissa, Kesia, etc. si aparecen)
   - Dolor de negocio real mencionado
   - Producto/servicio específico del cliente

3. **Pricing**: SOLO números reales mencionados en la transcripción. Si no hay número, monthlyMin/total = null. NUNCA inventes.

4. **Seniority**: Niuro busca SENIOR. Si la transcripción no especifica, asume Senior.

5. **PROHIBIDO** (rechaza tu propia respuesta si los usas):
   - Frases huecas: "colaborar con el equipo", "alcanzar objetivos", "desarrollar soluciones", "mejorar la experiencia", "garantizar la calidad", "establecer un proceso de gobernanza", "Riesgo de X" como title.
   - Palabras: potenciar, robusto, transformador, soluciones innovadoras, sinergias, leverage, empower, crucial, holístico, sin lugar a dudas.
   - Guion largo (—). Usa puntos, comas, dos puntos.

6. **Mitigaciones de riesgos**: cada body empieza con "Mitigación:" y describe lo que NIURO hace concretamente.

7. **Pills sugeridas**:
   - objective: "Business Critical", "AI Readiness", "Speed", "Integration"
   - governance: "Internal", "Agile", "Governance", "Ownership"

8. **Roadmap actividades**: 3 activities por tramo, cada una mencionando algo específico del cliente (su stack, sus stakeholders, su core business).

DEVUELVE SOLO ESTE JSON (sin texto antes ni después):

{
  "client": {
    "name": "Nombre real del cliente",
    "industry": "Industria detectada",
    "country": "País detectado",
    "website": "<dominio o url si la transcripción lo menciona, sino null. Ej: 'localshop.cl' o 'ruklo.com'>"
  },
  ${isStaff ? '"role": "Rol exacto con stack (ej: Senior Full Stack Developer · Django + Flutter)",' : '"duration": "X meses",'}
  ${pricingSchema},
  "summary": "150-200 palabras, 4 frases largas",
  "contextParagraph": "50-70 palabras",
  "dataPoints": ["bullet 1", "bullet 2", "bullet 3", "bullet 4", "bullet 5"],
  "objectiveCards": [{"title": "...", "body": "30-40 palabras", "pill": "..."}, ... 4 cards],
  "scopeCards": [{"title": "...", "body": "25-40 palabras"}, ... 6 cards],
  "governanceCards": [{"title": "...", "body": "25-40 palabras", "pill": "..."}, ... 4 cards],
  "team": [{
    "role": "Senior X · stack",
    "stack": "Tech 1 · Tech 2 · Tech 3",
    "modality": "Full-time dedicado · Ciudad / País",
    "responsibilities": ["bullet 1 específico", "bullet 2 específico", "bullet 3", "bullet 4", "bullet 5"]
  }],
  "roadmap": [
    {"period": "Semanas 1-2", "label": "Onboarding", "focus": "...", "activities": ["...","...","..."], "milestone": "..."},
    ... 4 tramos
  ],
  "risks": [{"title": "...", "body": "Mitigación: ..."}, ... 4 cards]
}`;

    // Pre-procesamiento server-side: si el user pasó una transcripción muy larga,
    // la comprimimos automáticamente con Llama 8B (30k TPM) para que quepa en
    // Llama 70B (12k TPM). El user no se entera — siempre funciona.
    const { transcript: finalTranscript, notes: finalNotes, compressed } = await compressIfNeeded(transcript, notes);

    const userPrompt = `${compressed ? 'TRANSCRIPCIÓN (comprimida automáticamente, conserva datos accionables):' : 'TRANSCRIPCIÓN DE LA REUNIÓN:'}
═══════════════════════════════════════════════
${finalTranscript}
═══════════════════════════════════════════════

${finalNotes && finalNotes.length > 5 ? 'NOTAS / CONCLUSIONES POST-REUNIÓN:\n═══════════════════════════════════════════════\n' + finalNotes + '\n═══════════════════════════════════════════════\n\n' : ''}Genera la propuesta completa en JSON, con la MISMA CALIDAD EDITORIAL del ejemplo de LocalShop arriba (summary 150-200 palabras, cards 25-40 palabras cada una, todo con datos reales del cliente).`;

    // Retry automático con backoff si pega rate limit (segundo intento tras 8s,
    // tercero tras 16s — Groq TPM se resetea cada minuto)
    const result = await callWithRetry({
      model: MODEL_DEEP,
      system,
      user: userPrompt,
      maxTokens: 5000,
      responseFormat: 'json',
    });

    // Set initial si vino vacío
    if (result.client && !result.client.initial && result.client.name) {
      result.client.initial = result.client.name.charAt(0).toUpperCase();
    }
    // Color de logo random
    if (result.client) {
      const colors = ['#0ea5e9', '#7c3aed', '#16a34a', '#dc2626', '#f59e0b', '#0891b2'];
      result.client.logoColor = colors[Math.floor(Math.random() * colors.length)];
    }
    // Sprint: si hay total + startDate, calcular milestones (20% setup + 3 cuotas)
    if (mode === 'sprint' && result.pricing && result.pricing.total && result.pricing.startDate) {
      const total = result.pricing.total;
      const setup = Math.round(total * 0.20);
      const remaining = total - setup;
      const per = Math.floor(remaining / 3);
      const last = remaining - per * 2;
      const startDate = new Date(result.pricing.startDate + 'T00:00:00');
      const ms = [{ date: result.pricing.startDate, amount: setup, note: 'Setup fee · 20%' }];
      for (let i = 1; i <= 3; i++) {
        const d = new Date(startDate);
        d.setMonth(d.getMonth() + i);
        ms.push({
          date: d.toISOString().slice(0, 10),
          amount: i === 3 ? last : per,
          note: i === 3 ? 'Cuota final · entrega' : `Cuota ${i}`,
        });
      }
      result.pricing.milestones = ms;
    }

    return jsonResponse(res, 200, result);
  } catch (e) {
    console.error('full-generate error:', e);
    return errorResponse(res, 500, e.message || 'Error generando propuesta', String(e));
  }
}
