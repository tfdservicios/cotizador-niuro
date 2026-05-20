/* global React, ReactDOM */
const { useState, useMemo, useEffect } = React;

// ============================================================
// User identity (self-declared, persiste en LocalStorage).
// No es auth real — solo permite atribuir propuestas a un nombre.
// ============================================================
const USER_KEY = 'niuro_user_name';
function getUserName() {
  try {
    return localStorage.getItem(USER_KEY) || '';
  } catch {
    return '';
  }
}
function setUserName(name) {
  try {
    localStorage.setItem(USER_KEY, String(name || '').trim());
  } catch {
    /* ignore */
  }
}

// ============================================================
// Empty proposal factory
// ============================================================
function emptyProposal(mode) {
  const today = new Date();
  const months = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ];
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
    pricing:
      mode === 'sprint'
        ? { currency: 'USD', total: null, iva: false, startDate: '', milestones: [] }
        : { currency: 'CLP', monthlyMin: null, monthlyMax: null, iva: true },
    summary: '',
    context: { paragraph: '', dataPoints: [] },
    badges: null,
    cards: { objective: null, scope: null, governance: null },
    roadmap: null,
    team: null,
    risks: null,
    // Cláusula de incorporación directa al payroll (Carlos Waech, 19 May 2026)
    // Por default está apagada. Se activa explícitamente desde el modal turbo o el editor.
    // installments: 1 (pago único, recomendado) | 3 | 5 (cuotas mensuales).
    absorption: { enabled: false, installments: 1 },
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
  const [retryingStorage, setRetryingStorage] = useState(false);
  const [draft, setDraft] = useState(null);
  const [showNamePrompt, setShowNamePrompt] = useState(!getUserName());
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [health, setHealth] = useState(null);
  // CSS is embedded as a JS string global (js/proposal-css.js) — no fetch needed.
  const proposalCss = window.NIURO_PROPOSAL_CSS || '';

  // Cargar FX overrides + health al boot (paralelo a propuestas).
  // F1.8: el polling se pausa cuando la tab está en background y dispara
  // un refresh inmediato al volver al foreground. Antes hacía un poll cada
  // 60s para siempre — con 5 founders × 3 tabs eran ~21,600 requests/día solo
  // de health.
  useEffect(() => {
    if (!window.NiuroAPI || !window.NiuroAPI.isAvailable) return;
    window.NiuroAPI.getSetting('fx_overrides', null).then((fx) => {
      if (fx && window.NiuroFX) window.NiuroFX.setRates(fx);
    });

    let cancelled = false;
    function poll() {
      if (cancelled || (typeof document !== 'undefined' && document.hidden)) return;
      window.NiuroAPI.getHealth().then((h) => {
        if (!cancelled) setHealth(h);
      });
    }
    poll(); // initial fetch
    const t = setInterval(poll, 60_000);
    const onVis = () => {
      if (!document.hidden) poll();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVis);
    };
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
        (window.NiuroLog || console).warn('[app] listProposals falló, usando seeds locales:', e);
        setProposals(fallback);
        setStorageWarning(
          'No pude conectar con el storage. Trabajando en modo local: tus cambios no se guardarán hasta que se restablezca la conexión.'
        );
      } finally {
        if (!cancelled) setLoadingProposals(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const setRoute = (r) => {
    if (r.name === 'new') {
      setShowModeSelector(true);
      return;
    }
    setRouteRaw(r);
  };

  const counts = useMemo(() => {
    const active = proposals.filter((p) => p.status !== 'archived');
    const owners = new Set();
    proposals.forEach((p) => {
      if (p.owner) owners.add(p.owner.trim());
    });
    return {
      all: active.length,
      staff: active.filter((p) => p.mode === 'staff-aug').length,
      sprint: active.filter((p) => p.mode === 'sprint').length,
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
    const p = proposals.find((x) => x.id === id);
    if (!p) return;
    // F2.9: la propuesta llega tal cual del KV. Si no tiene contenido generado,
    // el builder muestra empty state "¿Generar con IA?" en lugar de hidratar
    // con datos hardcoded (eso era P0-1, removido en F0).
    setDraft(p);
    setRouteRaw({ name: 'builder', proposalId: id });
  }

  // Persiste una propuesta (crea si !id, upsert si id). Optimistic update
  // en el estado local; si la API falla, mantenemos lo local y mostramos warning.
  async function handleSave(updated) {
    if (!updated) return null;
    const isNew = !updated.id;
    const localId = updated.id || 'p-pending-' + Date.now();
    const localPatch = { ...updated, id: localId };
    setProposals((prev) => {
      if (isNew) return [localPatch, ...prev];
      return prev.map((p) => (p.id === updated.id ? localPatch : p));
    });

    if (!window.NiuroAPI || !window.NiuroAPI.isAvailable) {
      return localPatch; // sin backend, queda solo en memoria
    }
    try {
      const saved = await window.NiuroAPI.saveProposal(isNew ? { ...updated } : updated);
      // Reemplazar el patch local con la versión persistida (id real + timestamps)
      setProposals((prev) => {
        const exists = prev.some((p) => p.id === saved.id);
        if (exists) return prev.map((p) => (p.id === saved.id || p.id === localId ? saved : p));
        // Reemplazar el placeholder con el saved
        return prev.map((p) => (p.id === localId ? saved : p));
      });
      setStorageWarning(null);
      return saved;
    } catch (e) {
      (window.NiuroLog || console).warn('[app] saveProposal falló:', e);
      setStorageWarning(
        'No pude guardar en el servidor. Tu propuesta sigue visible localmente, pero no estará disponible para el resto del equipo hasta que se restablezca la conexión.'
      );
      return localPatch;
    }
  }

  async function handleDelete(id, skipConfirm) {
    if (!id) return;
    if (!skipConfirm && !confirm('¿Borrar esta propuesta? Esta acción no se puede deshacer.'))
      return;
    const snapshot = proposals;
    setProposals((prev) => prev.filter((p) => p.id !== id));
    if (!window.NiuroAPI || !window.NiuroAPI.isAvailable) return;
    try {
      await window.NiuroAPI.deleteProposal(id);
    } catch (e) {
      (window.NiuroLog || console).warn('[app] deleteProposal falló:', e);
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
      window.NiuroShortcuts.register('mod+k', () => {
        setShowCommandPalette((s) => !s);
      }),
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
        if (showCommandPalette) {
          setShowCommandPalette(false);
          return;
        }
        if (showModeSelector) {
          setShowModeSelector(false);
          return;
        }
      }),
    ];
    return () => unsubs.forEach((u) => u && u());
  }, [showCommandPalette, showModeSelector, showNamePrompt, route.name]);

  let screen = null;
  if (route.name === 'dashboard') {
    screen = (
      <window.NiuroDashboard
        proposals={proposals}
        setRoute={routedSetRoute}
        initialFilter={route.filter}
        loading={loadingProposals}
        onDelete={handleDelete}
        onArchive={handleArchive}
        onSave={handleSave}
      />
    );
  } else if (route.name === 'analytics') {
    screen = window.NiuroAnalytics ? (
      <window.NiuroAnalytics proposals={proposals} setRoute={routedSetRoute} />
    ) : (
      <div style={{ padding: 40, color: 'var(--niuro-warm-gray)' }}>Cargando analíticas…</div>
    );
  } else if (route.name === 'team') {
    screen = <window.NiuroTeam proposals={proposals} setRoute={routedSetRoute} />;
  } else if (route.name === 'settings') {
    screen = <window.NiuroSettings />;
  } else if (route.name === 'builder' && draft) {
    screen = (
      <window.NiuroBuilder
        initialProposal={draft}
        setRoute={routedSetRoute}
        onSave={handleSave}
        proposalCss={proposalCss}
      />
    );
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
            <button
              className="storage-warning-retry"
              onClick={async () => {
                /* F2.10: reintento explícito. Antes el banner era no-actionable —
                   el usuario solo podía cerrarlo sin saber si recuperó conexión.
                   Ahora chequea el health endpoint y, si responde ok, re-carga
                   propuestas del KV en background. */
                if (retryingStorage) return;
                setRetryingStorage(true);
                try {
                  const h = await window.NiuroAPI.getHealth();
                  const kvOk = h && h.checks && h.checks.kv;
                  if (!kvOk) throw new Error('KV sigue caído');
                  const items = await window.NiuroAPI.listProposals();
                  if (items && items.length) setProposals(items);
                  setStorageWarning(null);
                } catch (e) {
                  (window.NiuroLog || console).warn('[app] retryStorage falló:', e);
                  // mantiene el warning; el usuario puede volver a intentar.
                } finally {
                  setRetryingStorage(false);
                }
              }}
              aria-label="Reintentar conexión"
              disabled={retryingStorage}
              title="Reintentar conexión con el storage"
            >
              {retryingStorage ? 'Reintentando…' : 'Reintentar'}
            </button>
            <button
              className="storage-warning-close"
              onClick={() => setStorageWarning(null)}
              aria-label="Cerrar"
              title="Cerrar (el problema sigue)"
            >
              ×
            </button>
          </div>
        )}
        {screen}
      </main>
      {showModeSelector && (
        <window.NiuroModeSelector
          onPick={handlePickMode}
          onClose={() => setShowModeSelector(false)}
        />
      )}
      {showNamePrompt && (
        <NamePrompt
          initial={getUserName()}
          onSave={(name) => {
            setUserName(name);
            setShowNamePrompt(false);
            // fuerza re-render
            setRouteRaw((r) => ({ ...r }));
          }}
          onClose={() => setShowNamePrompt(false)}
        />
      )}
      {window.NiuroCommandPalette && (
        <window.NiuroCommandPalette
          open={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
          proposals={proposals}
          setRoute={routedSetRoute}
          openNewProposal={(mode) => {
            if (mode) {
              handlePickMode(mode);
            } else {
              setShowModeSelector(true);
            }
          }}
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
    <div
      className="name-prompt-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && initial) onClose();
      }}
    >
      <form className="name-prompt-modal" onSubmit={submit}>
        <div className="name-prompt-eyebrow">Identifícate</div>
        <h2>¿Cómo te llamas?</h2>
        <p className="name-prompt-lead">
          Usamos tu nombre para marcar las propuestas que tú creas en el dashboard compartido del
          equipo. Lo puedes cambiar después desde el sidebar.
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
          {initial && (
            <button type="button" className="name-prompt-cancel" onClick={onClose}>
              Cancelar
            </button>
          )}
          <button
            type="submit"
            className="name-prompt-submit"
            disabled={String(name).trim().length < 2}
          >
            Continuar
          </button>
        </div>
      </form>
    </div>
  );
}

// ============================================================
// Boot
// ============================================================
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
