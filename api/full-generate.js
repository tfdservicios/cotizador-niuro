/* Full-generate: recibe transcripción + notas + modo, devuelve la PROPUESTA COMPLETA
   de una sola pasada: datos del cliente + pricing + contenido editorial.
   Equivale al flujo "Genspark": pegas todo, sale propuesta lista. */

import { callLLM, jsonResponse, errorResponse, readBody, NIURO_VOICE, MODEL_DEEP } from './_lib/llm.js';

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

    const system = `Eres el cotizador de Niuro. Tu trabajo: leer la transcripción de una reunión comercial y las notas, y devolver una propuesta comercial COMPLETA en JSON. ${NIURO_VOICE}

Modo: ${isStaff ? 'Staff Augmentation (perfil mensual renovable, presupuesto en moneda local del cliente)' : 'Project Sprint (consultoría con precio total cerrado y hitos de pago)'}.

Generarás:
1. Datos extraídos del cliente (nombre, industria, país, rol/duración, pricing).
2. Contenido editorial: ${cardCounts}

REGLAS DURAS (cumplir o se rechaza la respuesta):
- NUNCA inventes datos. Si la transcripción no menciona algo, marca null y "Pendiente por confirmar" en lugares editoriales.
- Pricing: SOLO números REALES mencionados en la transcripción. Si no hay número, pricing.monthlyMin/total = null. NUNCA inventes montos.
- Niuro busca SENIORS, no juniors. Si el rol detectado es "junior" o no especifica seniority, pon "Senior".
- Cards: máximo 35 palabras y 2 frases. Cero clichés ("colaborar con el equipo", "desarrollar soluciones", "alcanzar objetivos" → PROHIBIDOS).
- Cada card debe ser ESPECÍFICA al cliente: usa nombre del cliente, su industria, su stack, su dolor real, sus stakeholders. Ejemplos malos: "Análisis de requisitos", "Búsqueda de candidatos", "Encontrar desarrollador". Ejemplos buenos: "Conectar técnicamente LocalShop y LocalData", "Senior con criterio para incorporar IA en data".
- Voz founder a founder. Cero guion largo (—). Cero palabras prohibidas (potenciar, robusto, transformador, soluciones innovadoras, sinergias, leverage, empower, crucial).
- Empieza el summary con "Entendemos que [cliente] necesita..." y mete contexto del dolor real.
- contextParagraph: foco en negocio, no en tecnología. Mencionar cómo el rol impacta el core business del cliente.
- dataPoints: extraer de la transcripción industria, stack mencionado, retos puntuales, urgencia, stakeholders por nombre. Si la transcripción no lo dice, "Pendiente por confirmar".
- objectiveCards: 4 cards sobre por qué Niuro encaja. Pills tipo "Business Critical", "AI Readiness", "Speed", "Integration".
- scopeCards: 6 cards CONCRETAS de qué hace el rol en 30/60/90 días, ligado al dolor del cliente.
- governanceCards: 4 cards sobre cómo trabaja Niuro con el cliente. Pills "Internal", "Agile", "Governance", "Ownership".
- roadmap: 4 tramos con activities específicas al cliente. NO genéricas.
- risks: 4 riesgos reales (alcance difuso, dependencias del cliente, onboarding lento, alineación cultural) con mitigaciones desde Niuro.

Devuelve SOLO JSON con esta forma exacta:
{
  "client": {
    "name": "Nombre real del cliente extraído",
    "industry": "Industria detectada",
    "country": "País detectado",
    "initial": "Primera letra del nombre"
  },
  ${isStaff ? '"role": "Rol/perfil exacto a buscar (ej: Senior Full Stack Developer · Django + Flutter)",' : '"duration": "X meses",'}
  ${pricingSchema},
  "summary": "3-4 líneas para blue-box. Empieza con 'Entendemos que [cliente] necesita...'",
  "contextParagraph": "1 párrafo (max 60 palabras) describiendo el contexto del cliente con foco en negocio.",
  "dataPoints": [
    "5 bullets con datos clave de la transcripción (industria, stack, retos, urgencia, stakeholders). Si falta dato, 'Pendiente por confirmar'."
  ],
  "objectiveCards": [
    {"title": "...", "body": "...", "pill": "Tag corto"}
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

Devuelve EXACTAMENTE el número de cards/items pedido por modo.`;

    const userPrompt = `TRANSCRIPCIÓN DE LA REUNIÓN:
---
${transcript.slice(0, 16000)}
---

${notes && notes.length > 5 ? 'NOTAS / CONCLUSIONES POST-REUNIÓN:\n---\n' + notes.slice(0, 4000) + '\n---\n\n' : ''}Lee todo, extrae los datos del cliente con precisión, detecta el pricing real mencionado, y genera la propuesta completa en JSON.`;

    const result = await callLLM({
      model: MODEL_DEEP,
      system,
      user: userPrompt,
      maxTokens: 6000,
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
