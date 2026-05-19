/* global React, ReactDOM */
const { useState, useMemo, useEffect } = React;

// ============================================================
// User identity (self-declared, persiste en LocalStorage)
// No es auth real — solo permite atribuir propuestas a un nombre.
// ============================================================
const USER_KEY = 'niuro_user_name';
function getUserName() {
  try { return localStorage.getItem(USER_KEY) || ''; } catch { return ''; }
}
function setUserName(name) {
  try { localStorage.setItem(USER_KEY, String(name || '').trim()); } catch {}
}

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
    owner: getUserName() || 'Anónimo',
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
  const [proposals, setProposals] = useState([]);
  const [loadingProposals, setLoadingProposals] = useState(true);
  const [storageWarning, setStorageWarning] = useState(null);
  const [draft, setDraft] = useState(null);
  const [showNamePrompt, setShowNamePrompt] = useState(!getUserName());
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [health, setHealth] = useState(null);
  // CSS is embedded as a JS string global (js/proposal-css.js) — no fetch needed.
  const proposalCss = window.NIURO_PROPOSAL_CSS || '';

  // Cargar FX overrides + health al boot (paralelo a propuestas)
  useEffect(() => {
    if (!window.NiuroAPI || !window.NiuroAPI.isAvailable) return;
    window.NiuroAPI.getSetting('fx_overrides', null).then((fx) => {
      if (fx && window.NiuroFX) window.NiuroFX.setRates(fx);
    });
    window.NiuroAPI.getHealth().then(setHealth);
    // Refresh health cada 60s
    const t = setInterval(() => window.NiuroAPI.getHealth().then(setHealth), 60_000);
    return () => clearInterval(t);
  }, []);

  // Cargar propuestas del backend al boot. Si el backend no está disponible o
  // KV no está configurado, fallback a los seeds locales (modo demo).
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const fallback = window.NIURO_PROPOSALS || [];
      if (!window.NiuroAPI || !window.NiuroAPI.isAvailable) {
        if (!cancelled) {
          setProposals(fallback);
          setLoadingProposals(false);
        }
        return;
      }
      try {
        const items = await window.NiuroAPI.listProposals();
        if (cancelled) return;
        if (items && items.length) {
          setProposals(items);
        } else {
          // Backend vacío → mostrar seeds locales como ejemplos (no persistidos)
          setProposals(fallback);
        }
      } catch (e) {
        if (cancelled) return;
        console.warn('[app] listProposals falló, usando seeds locales:', e);
        setProposals(fallback);
        setStorageWarning('No pude conectar con el storage. Trabajando en modo local: tus cambios no se guardarán hasta que se restablezca la conexión.');
      } finally {
        if (!cancelled) setLoadingProposals(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const setRoute = (r) => {
    if (r.name === 'new') {
      setShowModeSelector(true);
      return;
    }
    setRouteRaw(r);
  };

  const counts = useMemo(() => {
    const active = proposals.filter(p => p.status !== 'archived');
    const owners = new Set();
    proposals.forEach(p => { if (p.owner) owners.add(p.owner.trim()); });
    return {
      all: active.length,
      staff: active.filter(p => p.mode === 'staff-aug').length,
      sprint: active.filter(p => p.mode === 'sprint').length,
      team: owners.size,
    };
  }, [proposals]);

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

  // Persiste una propuesta (crea si !id, upsert si id). Optimistic update
  // en el estado local; si la API falla, mantenemos lo local y mostramos warning.
  async function handleSave(updated) {
    if (!updated) return null;
    const isNew = !updated.id;
    const localId = updated.id || 'p-pending-' + Date.now();
    const localPatch = { ...updated, id: localId };
    setProposals(prev => {
      if (isNew) return [localPatch, ...prev];
      return prev.map(p => p.id === updated.id ? localPatch : p);
    });

    if (!window.NiuroAPI || !window.NiuroAPI.isAvailable) {
      return localPatch; // sin backend, queda solo en memoria
    }
    try {
      const saved = await window.NiuroAPI.saveProposal(isNew ? { ...updated } : updated);
      // Reemplazar el patch local con la versión persistida (id real + timestamps)
      setProposals(prev => {
        const exists = prev.some(p => p.id === saved.id);
        if (exists) return prev.map(p => (p.id === saved.id || p.id === localId) ? saved : p);
        // Reemplazar el placeholder con el saved
        return prev.map(p => p.id === localId ? saved : p);
      });
      setStorageWarning(null);
      return saved;
    } catch (e) {
      console.warn('[app] saveProposal falló:', e);
      setStorageWarning('No pude guardar en el servidor. Tu propuesta sigue visible localmente, pero no estará disponible para el resto del equipo hasta que se restablezca la conexión.');
      return localPatch;
    }
  }

  async function handleDelete(id, skipConfirm) {
    if (!id) return;
    if (!skipConfirm && !confirm('¿Borrar esta propuesta? Esta acción no se puede deshacer.')) return;
    const snapshot = proposals;
    setProposals(prev => prev.filter(p => p.id !== id));
    if (!window.NiuroAPI || !window.NiuroAPI.isAvailable) return;
    try {
      await window.NiuroAPI.deleteProposal(id);
    } catch (e) {
      console.warn('[app] deleteProposal falló:', e);
      setProposals(snapshot); // revert
      setStorageWarning('No pude borrar la propuesta en el servidor.');
    }
  }

  // Archive = save con status=archived (no es delete físico)
  async function handleArchive(proposal) {
    return handleSave(proposal);
  }

  // Wire openExisting into dashboard's setRoute
  const routedSetRoute = (r) => {
    if (r.name === 'builder' && r.proposalId) {
      openExisting(r.proposalId);
    } else {
      setRoute(r);
    }
  };

  // ============================================================
  // Shortcuts globales (depende de window.NiuroShortcuts)
  // ============================================================
  useEffect(() => {
    if (!window.NiuroShortcuts) return;
    const unsubs = [
      window.NiuroShortcuts.register('mod+k', () => { setShowCommandPalette((s) => !s); }),
      window.NiuroShortcuts.register('n', () => {
        // Solo si no hay modal/builder activo
        if (showCommandPalette || showNamePrompt) return false;
        if (route.name === 'builder') return false;
        setShowModeSelector(true);
      }),
      window.NiuroShortcuts.register('mod+1', () => setRouteRaw({ name: 'dashboard' })),
      window.NiuroShortcuts.register('mod+2', () => setRouteRaw({ name: 'team' })),
      window.NiuroShortcuts.register('mod+3', () => setRouteRaw({ name: 'analytics' })),
      window.NiuroShortcuts.register('mod+,', () => setRouteRaw({ name: 'settings' })),
      window.NiuroShortcuts.register('/', () => {
        if (window.__niuroFocusSearch) window.__niuroFocusSearch();
      }),
      window.NiuroShortcuts.register('escape', () => {
        if (showCommandPalette) { setShowCommandPalette(false); return; }
        if (showModeSelector) { setShowModeSelector(false); return; }
      }),
    ];
    return () => unsubs.forEach((u) => u && u());
  }, [showCommandPalette, showModeSelector, showNamePrompt, route.name]);

  let screen = null;
  if (route.name === 'dashboard') {
    screen = <window.NiuroDashboard
      proposals={proposals}
      setRoute={routedSetRoute}
      initialFilter={route.filter}
      loading={loadingProposals}
      onDelete={handleDelete}
      onArchive={handleArchive}
      onSave={handleSave}
    />;
  } else if (route.name === 'analytics') {
    screen = window.NiuroAnalytics
      ? <window.NiuroAnalytics proposals={proposals} setRoute={routedSetRoute} />
      : <div style={{ padding: 40, color: 'var(--niuro-warm-gray)' }}>Cargando analíticas…</div>;
  } else if (route.name === 'team') {
    screen = <window.NiuroTeam proposals={proposals} setRoute={routedSetRoute} />;
  } else if (route.name === 'settings') {
    screen = <window.NiuroSettings />;
  } else if (route.name === 'builder' && draft) {
    screen = <window.NiuroBuilder initialProposal={draft} setRoute={routedSetRoute} onSave={handleSave} proposalCss={proposalCss} />;
  }

  return (
    <div className="app">
      <window.NiuroUI.Sidebar
        route={route}
        setRoute={setRoute}
        counts={counts}
        userName={getUserName()}
        onChangeUserName={() => setShowNamePrompt(true)}
        onOpenCommandPalette={() => setShowCommandPalette(true)}
        health={health}
      />
      <main className="main">
        {storageWarning && (
          <div className="storage-warning">
            <span className="storage-warning-icon">!</span>
            <span>{storageWarning}</span>
            <button onClick={() => setStorageWarning(null)} aria-label="Cerrar">×</button>
          </div>
        )}
        {screen}
      </main>
      {showModeSelector && (
        <window.NiuroModeSelector onPick={handlePickMode} onClose={() => setShowModeSelector(false)} />
      )}
      {showNamePrompt && (
        <NamePrompt
          initial={getUserName()}
          onSave={(name) => { setUserName(name); setShowNamePrompt(false); /* fuerza re-render */ setRouteRaw(r => ({ ...r })); }}
          onClose={() => setShowNamePrompt(false)}
        />
      )}
      {window.NiuroCommandPalette && (
        <window.NiuroCommandPalette
          open={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
          proposals={proposals}
          setRoute={routedSetRoute}
          openNewProposal={(mode) => { if (mode) { handlePickMode(mode); } else { setShowModeSelector(true); } }}
          openNamePrompt={() => setShowNamePrompt(true)}
        />
      )}
    </div>
  );
}

// ============================================================
// NamePrompt — modal para que cada user se identifique al primer load
// ============================================================
function NamePrompt({ initial, onSave, onClose }) {
  const [name, setName] = useState(initial || '');
  function submit(e) {
    e?.preventDefault();
    const clean = String(name || '').trim();
    if (clean.length < 2) return;
    onSave(clean);
  }
  return (
    <div className="name-prompt-overlay" onClick={(e) => { if (e.target === e.currentTarget && initial) onClose(); }}>
      <form className="name-prompt-modal" onSubmit={submit}>
        <div className="name-prompt-eyebrow">Identifícate</div>
        <h2>¿Cómo te llamas?</h2>
        <p className="name-prompt-lead">
          Usamos tu nombre para marcar las propuestas que tú creas en el dashboard compartido del equipo. Lo puedes cambiar después desde el sidebar.
        </p>
        <input
          type="text"
          className="name-prompt-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tomás, Marco, Larissa…"
          autoFocus
        />
        <div className="name-prompt-actions">
          {initial && <button type="button" className="name-prompt-cancel" onClick={onClose}>Cancelar</button>}
          <button type="submit" className="name-prompt-submit" disabled={String(name).trim().length < 2}>Continuar</button>
        </div>
      </form>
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
