/* Full-generate: recibe transcripción + notas + modo, devuelve la PROPUESTA COMPLETA
   de una sola pasada: datos del cliente + pricing + contenido editorial.
   Equivale al flujo "Genspark": pegas todo, sale propuesta lista.

   Calidad benchmark: propuesta LocalShop hecha a mano. Cards 27-40 palabras,
   summary 150-200 palabras, todo con stakeholders por nombre, stack específico,
   dolor real. Cero generic slop. */

import { callLLM, jsonResponse, errorResponse, readBody, NIURO_VOICE, MODEL_DEEP } from './_lib/llm.js';

const FEW_SHOT_EXAMPLE = `EJEMPLO DE PROPUESTA EXCELENTE (LocalShop, Staff Aug, Senior Full Stack Developer · Django + Flutter):

summary (167 palabras, 4 frases con dolor + solución + objetivo):
"Entendemos que LocalShop necesita incorporar un perfil senior que pueda entrar rápido, integrarse al negocio y hacerse cargo de una parte crítica de la operación: conectar LocalShop y LocalData desde una mirada full stack, con criterio de producto y foco real en data. Hoy el dolor no es solo cubrir una vacante difícil; el desafío es sumar a una persona que domine Django y Flutter, entienda Python y SQL, y además traiga experiencia aplicando IA para optimizar un flujo de información que hoy es central para el negocio. Nuestra propuesta es acompañaros con un servicio de staff augmentation orientado a velocidad, validación técnica y encaje real con el contexto del cliente, presentando una shortlist de perfiles validados en 6 a 10 días y manteniendo seguimiento activo durante toda la integración. El objetivo de negocio es claro: reducir el riesgo de contratación, acelerar la capacidad de ejecución y fortalecer el corazón de la operación de data con un Senior Full Stack Developer que aporte desde el primer mes."

contextParagraph (60 palabras, foco en negocio):
"LocalShop opera sobre un modelo donde el software en terreno captura información de inventario y ventas del canal tradicional, y esa data alimenta a LocalData para generar inteligencia de mercado. Por eso, este rol no es accesorio: impacta directamente el core business y la capacidad de escalar con mayor eficiencia."

dataPoints (5 bullets con datos reales de la transcripción, NO genéricos):
- "Equipo actual exacto y estructura técnica completa: Pendiente por confirmar. Sponsors directos: Marco y Larissa."
- "Industria y foco: tecnología aplicada a retail tradicional y explotación de data para inteligencia comercial."
- "Stack y capacidades objetivo: Django, Flutter, Python, SQL y criterio práctico para incorporar IA en procesos de datos."
- "Retos principales: escasez de perfiles senior, preferencia de presencialidad en Santiago y necesidad de un perfil con seniority real para un rol crítico."
- "Urgencia: el rol debe tender un puente operativo entre LocalShop y LocalData y mejorar la capacidad de ejecución del negocio en el corto plazo."

objectiveCards (4 cards, body 30-45 palabras CADA UNA, específicas al cliente):
[
  {"title": "Rol crítico para el core de data", "body": "Nuestro foco es encontrar un perfil que no solo construya software, sino que entienda que la data es el corazón del negocio y que su trabajo impacta directamente en la calidad, velocidad y trazabilidad de la información que LocalShop monetiza.", "pill": "Business Critical"},
  {"title": "Seniority con visión de IA aplicada", "body": "Priorizamos candidatos con base sólida en Django, Flutter, Python y SQL, pero con una capa adicional de criterio para incorporar IA en procesos de limpieza, análisis y optimización del funnel de datos.", "pill": "AI Readiness"},
  {"title": "Velocidad sin sacrificar validación", "body": "Activamos un proceso que combina matching asistido por IA, filtro humano, evaluación de soft skills y validación técnica, para presentaros perfiles shortlistados con rapidez y con mucha más precisión que una búsqueda tradicional.", "pill": "Speed"},
  {"title": "Integración real con el equipo", "body": "Diseñamos el servicio para que el perfil se integre como parte operativa del equipo, alineado con los stakeholders clave y con la dinámica de trabajo que el cliente defina para la oficina de Santiago.", "pill": "Integration"}
]

scopeCards (6 cards, body 25-40 palabras, ligadas al cliente):
[
  {"title": "Onboarding de negocio y accesos (30 días)", "body": "Durante las primeras semanas alineamos contexto de negocio, stakeholders, herramientas, repositorios y expectativas de presencialidad, para que el perfil entre con claridad operativa desde el día uno."},
  {"title": "Discovery técnico y priorización (30 días)", "body": "Revisamos arquitectura, flujo de datos, deuda técnica y backlog inmediato, identificando quick wins y definiendo un plan realista para ordenar la ejecución sobre LocalShop y LocalData."},
  {"title": "Optimización del funnel de data con IA (60 días)", "body": "Buscamos que el perfil proponga e implemente mejoras concretas para acelerar limpieza, procesamiento y explotación de datos, incorporando automatización e IA donde tenga sentido de negocio."},
  {"title": "Ejecución full stack sobre productos clave (60 días)", "body": "El alcance contempla trabajo directo sobre backend y frontend, con foco en estabilidad, mantenibilidad y mejoras sobre las capas que conectan la captura de información con su explotación comercial."},
  {"title": "Estabilización operativa y buenas prácticas (90 días)", "body": "A partir del tercer mes esperamos consolidar rituales, criterios de calidad y documentación mínima para reducir dependencia táctica y dar mayor previsibilidad al delivery del equipo."},
  {"title": "Visibilidad para decisiones de negocio (90 días)", "body": "El servicio debe dejar capacidad instalada, mayor claridad sobre el roadmap y una base técnica más fuerte para decidir nuevas contrataciones, prioridades de producto y siguientes automatizaciones."}
]

governanceCards (4 cards):
[
  {"title": "Integración al equipo", "body": "El perfil propuesto operará como parte del equipo, con interacción directa con Marco, coordinación con Larissa y alineación con los responsables de negocio, producto y data que participen del día a día.", "pill": "Internal"},
  {"title": "Cadencia operativa", "body": "Nuestra cadencia parte desde la búsqueda con rapidez, shortlist en 6 a 10 días, y continúa con seguimiento semanal de integración, prioridades y performance para que el servicio no pierda tracción tras la contratación.", "pill": "Agile"},
  {"title": "Gobernanza y reporting", "body": "Mantenemos visibilidad ejecutiva sobre avance, riesgos y puntos de bloqueo. Nuestro objetivo es que el cliente pueda tomar decisiones rápido, con información clara y sin perder control del servicio.", "pill": "Governance"},
  {"title": "Ownership del servicio", "body": "Nosotros no nos limitamos a presentar candidatos. Acompañamos la relación, hacemos seguimiento técnico y de encaje, y actuamos con rapidez si vemos señales de desalineación para proteger el resultado del servicio.", "pill": "Ownership"}
]

team (responsabilidades específicas del cliente, 5 bullets):
[{
  "role": "Senior Full Stack Developer",
  "stack": "Django · Flutter · Python · SQL · IA aplicada",
  "modality": "Full-time dedicado · Santiago / Chile",
  "responsibilities": [
    "Conectar técnicamente LocalShop y LocalData con foco en continuidad operativa.",
    "Desarrollar y mantener funcionalidades full stack sobre componentes críticos.",
    "Optimizar procesos de datos y proponer automatizaciones con IA donde aporten valor real.",
    "Trabajar con criterio de negocio sobre un entorno donde la data define el producto.",
    "Alinear ejecución con stakeholders clave y elevar el estándar técnico del equipo."
  ]
}]

risks (4 cards, mitigaciones desde Niuro 25-40 palabras):
[
  {"title": "Alcance poco definido", "body": "Mitigación: nosotros alineamos prioridades desde el inicio, traducimos el dolor del negocio en foco operativo y hacemos seguimiento continuo para que el perfil no termine absorbido por urgencias desconectadas del objetivo principal."},
  {"title": "Dependencias internas del cliente", "body": "Mitigación: trabajamos con visibilidad sobre stakeholders, bloqueos y decisiones pendientes, para que la persona asignada tenga contexto, capacidad de avanzar y ownership real sobre el servicio."},
  {"title": "Onboarding lento por accesos", "body": "Mitigación: activamos un checklist de inicio y empujamos la coordinación de accesos, herramientas y documentación desde la primera semana, evitando que el tiempo de ramp-up se alargue innecesariamente."},
  {"title": "Alineación cultural y comunicación", "body": "Mitigación: además de validar la parte técnica, filtramos capacidad de comunicación, seniority y encaje con un entorno exigente donde el rol debe convivir con negocio, data y operación en el día a día."}
]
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
   - summary: 150-200 palabras, 4 párrafos/frases largas. Estructura: dolor → solución Niuro → cómo lo hacemos → objetivo de negocio.
   - contextParagraph: 50-70 palabras, narrativa de negocio (NO tech).
   - card.body (objective/scope/governance/risks): 25-40 palabras CADA UNA. Si tienes < 20, REESCRIBE con más sustancia.
   - dataPoints: 5 bullets, cada uno 15-25 palabras, con info ESPECÍFICA detectada en la transcripción.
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
    "country": "País detectado"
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

    const userPrompt = `TRANSCRIPCIÓN DE LA REUNIÓN:
═══════════════════════════════════════════════
${transcript.slice(0, 18000)}
═══════════════════════════════════════════════

${notes && notes.length > 5 ? 'NOTAS / CONCLUSIONES POST-REUNIÓN:\n═══════════════════════════════════════════════\n' + notes.slice(0, 4000) + '\n═══════════════════════════════════════════════\n\n' : ''}Genera la propuesta completa en JSON, con la MISMA CALIDAD EDITORIAL del ejemplo de LocalShop arriba (summary 150-200 palabras, cards 25-40 palabras cada una, todo con datos reales del cliente).`;

    const result = await callLLM({
      model: MODEL_DEEP,
      system,
      user: userPrompt,
      maxTokens: 8000,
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
