/* global React, ReactDOM */
const { useState, useMemo } = React;

// ============================================================
// Empty proposal factory
// ============================================================
function emptyProposal(mode) {
  const today = new Date();
  const months = ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'];
  const date = `${months[today.getMonth()]} ${today.getFullYear()}`;
  return {
    id: null,
    mode,
    status: 'draft',
    date,
    createdAt: today.toISOString().slice(0, 10),
    updatedAt: today.toISOString().slice(0, 10),
    owner: 'Tomás Ffrench-Davis',
    client: { name: '', industry: '', country: '', initial: '', logoColor: '#3B5FE5' },
    role: '',
    duration: mode === 'sprint' ? '3 meses' : '',
    transcript: '',
    notes: '',
    pricing: mode === 'sprint'
      ? { currency: 'USD', total: null, iva: false, startDate: '', milestones: [] }
      : { currency: 'CLP', monthlyMin: null, monthlyMax: null, iva: true },
    summary: '',
    context: { paragraph: '', dataPoints: [] },
    badges: null,
    cards: { objective: null, scope: null, governance: null },
    roadmap: null,
    team: null,
    risks: null,
    generated: false,
  };
}

// ============================================================
// APP
// ============================================================
function App() {
  const [route, setRouteRaw] = useState({ name: 'dashboard' });
  const [showModeSelector, setShowModeSelector] = useState(false);
  const [proposals, setProposals] = useState(window.NIURO_PROPOSALS);
  const [draft, setDraft] = useState(null);
  // CSS is embedded as a JS string global (js/proposal-css.js) — no fetch needed.
  const proposalCss = window.NIURO_PROPOSAL_CSS || '';

  const setRoute = (r) => {
    if (r.name === 'new') {
      setShowModeSelector(true);
      return;
    }
    setRouteRaw(r);
  };

  const counts = useMemo(() => ({
    all: proposals.length,
    staff: proposals.filter(p => p.mode === 'staff-aug').length,
    sprint: proposals.filter(p => p.mode === 'sprint').length,
  }), [proposals]);

  function handlePickMode(mode) {
    const fresh = emptyProposal(mode);
    setDraft(fresh);
    setShowModeSelector(false);
    setRouteRaw({ name: 'builder', proposalId: null });
  }

  function openExisting(id) {
    const p = proposals.find(x => x.id === id);
    if (!p) return;
    // Hydrate with the rich generated data so the preview looks complete.
    // We attach the same example data as if the AI had already generated.
    const hydrated = hydrateExistingProposal(p);
    setDraft(hydrated);
    setRouteRaw({ name: 'builder', proposalId: id });
  }

  function handleSave(updated) {
    if (!updated) return;
    if (!updated.id) {
      const id = 'p-' + Date.now();
      const withId = { ...updated, id };
      setProposals(prev => [withId, ...prev]);
    } else {
      setProposals(prev => prev.map(p => p.id === updated.id ? updated : p));
    }
  }

  // Wire openExisting into dashboard's setRoute
  const routedSetRoute = (r) => {
    if (r.name === 'builder' && r.proposalId) {
      openExisting(r.proposalId);
    } else {
      setRoute(r);
    }
  };

  let screen = null;
  if (route.name === 'dashboard') {
    screen = <window.NiuroDashboard proposals={proposals} setRoute={routedSetRoute} initialFilter={route.filter} />;
  } else if (route.name === 'team') {
    screen = <window.NiuroTeam />;
  } else if (route.name === 'settings') {
    screen = <window.NiuroSettings />;
  } else if (route.name === 'builder' && draft) {
    screen = <window.NiuroBuilder initialProposal={draft} setRoute={routedSetRoute} onSave={handleSave} proposalCss={proposalCss} />;
  }

  return (
    <div className="app">
      <window.NiuroUI.Sidebar route={route} setRoute={setRoute} counts={counts} />
      <main className="main">
        {screen}
      </main>
      {showModeSelector && (
        <window.NiuroModeSelector onPick={handlePickMode} onClose={() => setShowModeSelector(false)} />
      )}
    </div>
  );
}

// ============================================================
// Hydrate seed proposals so opening them shows rich preview
// ============================================================
function hydrateExistingProposal(p) {
  if (p.id === 'p-localshop-may26') {
    return {
      ...p,
      role: 'Senior Full Stack Developer',
      transcript: '',
      generated: true,
      summary: 'Entendemos que LocalShop necesita incorporar un perfil senior que pueda entrar rápido, integrarse al negocio y hacerse cargo de una parte crítica de la operación: conectar LocalShop y LocalData desde una mirada full stack, con criterio de producto y foco real en data. El objetivo es claro: reducir el riesgo de contratación, acelerar la capacidad de ejecución y fortalecer el corazón de la operación de data con un Senior Full Stack Developer que aporte desde el primer mes.',
      context: {
        paragraph: '<strong>LocalShop</strong> opera sobre un modelo donde el software en terreno captura información de inventario y ventas del canal tradicional, y esa data alimenta a LocalData para generar inteligencia de mercado. Por eso, este rol no es accesorio: impacta directamente el core business y la capacidad de escalar con mayor eficiencia.',
        dataPoints: [
          'Equipo actual exacto y estructura técnica completa: <span class="pending">Pendiente por confirmar</span>. Sí identificamos como sponsors directos a Marco y Larissa en el proceso.',
          'Industria y foco: tecnología aplicada a retail tradicional y explotación de data para inteligencia comercial.',
          'Stack y capacidades objetivo: Django, Flutter, Python, SQL y criterio práctico para incorporar IA en procesos de datos.',
          'Retos principales: escasez de perfiles senior, preferencia de presencialidad en Santiago y necesidad de un perfil con seniority real para un rol crítico.',
          'Urgencia: el rol debe tender un puente operativo entre LocalShop y LocalData y mejorar la capacidad de ejecución del negocio en el corto plazo.',
          'Stakeholders involucrados: Marco, Larissa y equipos vinculados a producto, data y operación <strong>(detalle final pendiente por confirmar)</strong>.',
        ],
      },
      cards: {
        objective: [
          { icon: '▤', title: 'Rol crítico para el core de data', body: 'Nuestro foco es encontrar un perfil que no solo construya software, sino que entienda que la data es el corazón del negocio y que su trabajo impacta directamente la calidad, velocidad y trazabilidad de la información que LocalShop monetiza.', pill: 'Business Critical' },
          { icon: '✦', title: 'Seniority con visión de IA aplicada', body: 'Priorizamos candidatos con base sólida en Django, Flutter, Python y SQL, pero con una capa adicional de criterio para incorporar IA en procesos de limpieza, análisis y optimización del funnel de datos.', pill: 'AI Readiness' },
          { icon: '↗', title: 'Velocidad sin sacrificar validación', body: 'Activamos un proceso que combina matching asistido por IA, filtro humano, evaluación de soft skills y validación técnica, para presentaros perfiles shortlistados con rapidez y precisión.', pill: 'Speed' },
          { icon: '◍', title: 'Integración real con el equipo', body: 'Diseñamos el servicio para que el perfil se integre como parte operativa del equipo, alineado con los stakeholders clave y con la dinámica de trabajo que el cliente defina para Santiago.', pill: 'Integration' },
        ],
        scope: null,
        governance: null,
      },
    };
  }
  if (p.id === 'p-empowerup-apr26') {
    return {
      ...p,
      duration: '3 meses',
      transcript: '',
      generated: true,
      deliverablesShort: 'EmpowerUp MVP1 (B2C, B2B, PRO, IA no-code) + Plataforma USE™ (formación certificada, diplomas, directorio, analytics)',
      summary: 'EmpowerUp es una plataforma HealthTech chilena con comunidad base de 60,000 personas y 100+ terapeutas certificados. Su misión: autoconocimiento emocional profundo, journaling guiado por IA y matching terapéutico de alta compatibilidad. Este sprint cubre dos proyectos complementarios: el <strong>MVP1 de EmpowerUp</strong> y la <strong>Plataforma Unified Self Evolution™ (USE)</strong>. Ambos se construyen en paralelo como un único sprint de 3 meses. Precio cerrado por todos los entregables, sin sorpresas.',
      context: {
        paragraph: 'EmpowerUp enfrenta el desafío de construir un producto de salud mental escalable en el menor tiempo posible. Pasamos de un modelo tradicional de staff augmentation a un enfoque ágil orientado exclusivamente a resultados y entregables tangibles.',
        dataPoints: [
          'Empresa: EmpowerApp SpA (RUT: 78.296.915-3). Dirección: roto chileno lt40 pc 21, Talagante, RM.',
          'Contacto: Cristóbal Córdova (RUT: 17.958.462-k) — cristobal@empowerup.cl (+1 323 238 5536).',
          'Stack técnico: React/Next.js, FastAPI, PostgreSQL, AWS, integraciones ML/IA.',
          'Alcance: Modelo B2C + B2B con 4 roles (usuario, terapeuta, empresa, account manager).',
        ],
      },
      generated: true,
    };
  }
  return { ...p, transcript: '', generated: true, summary: p.summary, context: { paragraph: '', dataPoints: [] } };
}

// ============================================================
// Boot
// ============================================================
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
