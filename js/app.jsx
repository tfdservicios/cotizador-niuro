/* global React, ReactDOM */
const { useState, useMemo, useEffect, useRef } = React;

// ============================================================
// User identity (F2.11: Clerk-only, modo legacy borrado)
// ============================================================
// getUserName() delega en NiuroClerk. El NamePrompt de localStorage
// fue eliminado en F2.11 — Clerk es la única fuente de identidad.
function getUserName() {
  return (window.NiuroClerk && window.NiuroClerk.getUserName()) || '';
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
  // F2.11: Clerk es required. clerkActive = false solo si el pk es inválido/placeholder.
  const clerkActive = !!(window.NiuroClerk && window.NiuroClerk.isEnabled());
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [health, setHealth] = useState(null);
  // CSS is embedded as a JS string global (js/proposal-css.js) — no fetch needed.
  const proposalCss = window.NIURO_PROPOSAL_CSS || '';
  // F2.11: Clerk state. `clerkReady` se vuelve true cuando ensureLoaded() resolvió.
  // `clerkUser` refleja el sign-in state actual.
  const [clerkReady, setClerkReady] = useState(false);
  const [clerkUser, setClerkUser] = useState(null);
  const userButtonRef = useRef(null);
  // Ref para montar el componente SignIn de Clerk directamente en el gate.
  // mountSignIn() es más robusto que openSignIn() (no depende de z-index ni de modal API).
  const signInMountRef = useRef(null);

  // Boot Clerk si está enabled. Setea un listener para cambios de sign-in state.
  useEffect(() => {
    if (!window.NiuroClerk || !window.NiuroClerk.isEnabled()) {
      // Clerk deshabilitado → modo legacy, marcamos ready inmediatamente
      setClerkReady(true);
      return;
    }
    let cancelled = false;
    window.NiuroClerk.ensureLoaded().then((clerk) => {
      if (cancelled) return;
      setClerkReady(true);
      setClerkUser(clerk ? clerk.user : null);
    });
    const unsub = window.NiuroClerk.onChange((clerk) => {
      if (cancelled) return;
      setClerkUser(clerk ? clerk.user : null);
    });
    return () => {
      cancelled = true;
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  // Cuando hay user, montar el UserButton en el elemento ref.
  // Cuando se hace sign-out, el listener actualiza clerkUser → re-render.
  useEffect(() => {
    if (!clerkUser || !userButtonRef.current) return;
    const cleanup = window.NiuroClerk.mountUserButton(userButtonRef.current, {
      afterSignOutUrl: '/',
    });
    return cleanup;
  }, [clerkUser]);

  // Cuando no hay user y el gate es visible, montar el componente SignIn de Clerk
  // directamente en el gate. Esto es más robusto que openSignIn() (modal API):
  //   · No depende de z-index relativo entre el gate y el portal de Clerk.
  //   · Compatible con todos los modos de Clerk (redirect, modal, embedded).
  //   · Si el user cancela, el componente sigue montado sin re-trigger.
  const showSignInGateComputed = clerkReady && clerkActive && !clerkUser;
  useEffect(() => {
    if (!showSignInGateComputed || !signInMountRef.current || !window.Clerk) return;
    try {
      window.Clerk.mountSignIn(signInMountRef.current);
    } catch (e) {
      (window.NiuroLog || console).warn('[app] mountSignIn falló:', e);
    }
    return () => {
      if (signInMountRef.current && window.Clerk) {
        try {
          window.Clerk.unmountSignIn(signInMountRef.current);
        } catch (_) {
          /* ignore */
        }
      }
    };
  }, [showSignInGateComputed]);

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
        if (showCommandPalette) return false;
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
  }, [showCommandPalette, showModeSelector, route.name]);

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

  // F2.1: sign-in gate. Si Clerk está activo y no hay usuario logueado,
  // Gate: bloquea la UI mientras no hay sesión activa.
  // Clerk monta su SignIn component via useEffect (mountSignIn) → sin problemas de z-index.
  const showSignInGate = showSignInGateComputed;

  return (
    <div className="app">
      <window.NiuroUI.Sidebar
        route={route}
        setRoute={setRoute}
        counts={counts}
        userName={getUserName()}
        onChangeUserName={() => window.NiuroClerk?.openUserProfile?.()}
        onOpenCommandPalette={() => setShowCommandPalette(true)}
        health={health}
      />
      {clerkActive && clerkUser && (
        <div
          ref={userButtonRef}
          className="clerk-user-button-mount"
          style={{ position: 'fixed', top: 16, right: 16, zIndex: 100 }}
        />
      )}
      {showSignInGate && (
        <div
          className="clerk-signin-gate"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.92)',
            zIndex: 200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {/* Clerk monta su componente SignIn aquí directamente.
              mountSignIn() es más robusto que openSignIn(): no depende de z-index
              ni de la modal API (que cambió entre versiones de clerk-js v5→v6). */}
          <div ref={signInMountRef} />
        </div>
      )}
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
          openUserProfile={() => window.NiuroClerk?.openUserProfile?.()}
        />
      )}
    </div>
  );
}

// ============================================================
// Boot
// ============================================================
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
