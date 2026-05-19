/* global React */

// ============================================================
// Icons (Lucide-style inline SVG, currentColor stroke)
// ============================================================
const Ico = {
  Grid: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  Plus: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  File: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  ),
  Users: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  ),
  Cog: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ),
  Search: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  ),
  Send: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 2 11 13" />
      <path d="M22 2 15 22l-4-9-9-4z" />
    </svg>
  ),
  Download: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  ),
  Check: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  CheckList: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="9 11 12 14 22 4" />
      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
    </svg>
  ),
  X: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 6 6 18M6 6l18 18" />
    </svg>
  ),
  Sparkles: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z" />
    </svg>
  ),
  ArrowRight: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  ),
  ArrowLeft: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  ),
  Refresh: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
      <path d="M3 21v-5h5" />
    </svg>
  ),
  More: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
      <circle cx="5" cy="12" r="1" />
    </svg>
  ),
  UserPlus: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="8.5" cy="7" r="4" />
      <line x1="20" y1="8" x2="20" y2="14" />
      <line x1="23" y1="11" x2="17" y2="11" />
    </svg>
  ),
  Bolt: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  ),
  Edit: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  ),
  ZoomIn: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="11" y1="8" x2="11" y2="14" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  ),
  ZoomOut: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
      <line x1="8" y1="11" x2="14" y2="11" />
    </svg>
  ),
  Open: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  ),
  Paperclip: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" />
    </svg>
  ),
  FileText: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
  BarChart: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
      <line x1="2" y1="20" x2="22" y2="20" />
    </svg>
  ),
  TrendingUp: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  ),
  Filter: () => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  ),
};

// Small status dot pill
function StatusBadge({ status }) {
  const label = window.STATUS_LABELS[status] || status;
  return (
    <span className={`prop-status ${status}`}>
      <span className="dot"></span>
      {label}
    </span>
  );
}

function ModePill({ mode, dense }) {
  const isStaff = mode === 'staff-aug';
  return (
    <span className={`prop-mode-pill ${isStaff ? 'staff' : 'sprint'}`}>
      {dense ? (isStaff ? 'Staff' : 'Sprint') : isStaff ? 'Staff Aug' : 'Sprint'}
    </span>
  );
}

function NiuroMark({ size = 28 }) {
  // Isotipo oficial de Niuro (path del archivo Isotipo_Amarillo_Niuro.svg)
  return (
    <img
      src="assets/isotipo-niuro.svg"
      alt="Niuro"
      width={size}
      height={size}
      style={{ display: 'block' }}
    />
  );
}

function Sidebar({
  route,
  setRoute,
  counts,
  userName,
  onChangeUserName,
  onOpenCommandPalette,
  health,
}) {
  const [searchFocused, setSearchFocused] = React.useState(false);
  const searchRef = React.useRef(null);

  // Expose para que shortcuts globales hagan focus()
  React.useEffect(() => {
    window.__niuroFocusSearch = () => {
      searchRef.current?.focus();
    };
    return () => {
      delete window.__niuroFocusSearch;
    };
  }, []);

  const links = [
    { id: 'dashboard', label: 'Propuestas', icon: Ico.Grid, count: counts.all, shortcut: '⌘1' },
    { id: 'analytics', label: 'Analíticas', icon: Ico.BarChart, shortcut: '⌘3' },
    { id: 'team', label: 'Equipo', icon: Ico.Users, count: counts.team || 0, shortcut: '⌘2' },
    { id: 'settings', label: 'Ajustes', icon: Ico.Cog, shortcut: '⌘,' },
  ];

  // Health-derived status
  const aiOk = health?.checks?.groq;
  const kvOk = health?.checks?.kv;
  const allOk = aiOk && kvOk;
  const statusLabel = !health
    ? 'Conectando…'
    : allOk
      ? 'Backend OK'
      : !aiOk
        ? 'IA caída'
        : !kvOk
          ? 'Sin storage'
          : 'Degradado';
  const statusMeta = !health ? '...' : aiOk ? 'Llama 3.3' : 'sin IA';

  // Mini stats para footer
  const activeProposals = counts.all || 0;

  return (
    <aside className="sidebar">
      {/* BRAND HEADER */}
      <div className="sidebar-brand">
        <div className="brand-mark-wrap">
          <NiuroMark size={28} />
        </div>
        <div className="brand-text">
          <strong>niuro</strong>
          <span>cotizador</span>
        </div>
        <button className="brand-version" title="v3.1 · Última actualización: hoy">
          v3.1
        </button>
      </div>

      {/* CTA PRIMARIO */}
      <button className="sidebar-cta" onClick={() => setRoute({ name: 'new' })}>
        <span className="cta-icon">
          <Ico.Plus />
        </span>
        <span className="cta-label">Nueva propuesta</span>
        <span className="cta-shortcut">N</span>
      </button>

      {/* SEARCH → abre command palette */}
      <button
        type="button"
        className={`sidebar-search as-button ${searchFocused ? 'focused' : ''}`}
        onClick={() => onOpenCommandPalette && onOpenCommandPalette()}
        onFocus={() => setSearchFocused(true)}
        onBlur={() => setSearchFocused(false)}
        ref={searchRef}
        title="Buscar (⌘K)"
      >
        <Ico.Search />
        <span className="sidebar-search-placeholder">Buscar propuestas o comandos…</span>
        <span className="search-shortcut">⌘K</span>
      </button>

      {/* WORKSPACE NAV */}
      <div className="sidebar-section">
        <span>Workspace</span>
      </div>
      <nav className="sidebar-nav">
        {links.map((L) => (
          <button
            key={L.id}
            className={`sidebar-link ${route.name === L.id ? 'active' : ''}`}
            onClick={() => setRoute({ name: L.id })}
          >
            <span className="link-active-bar"></span>
            <L.icon />
            <span className="link-label">{L.label}</span>
            {L.count != null && <span className="count">{L.count}</span>}
            {L.shortcut && !L.count && <span className="link-shortcut">{L.shortcut}</span>}
          </button>
        ))}
      </nav>

      {/* FILTROS */}
      <div className="sidebar-section">
        <span>Filtros</span>
        <span className="section-meta">{counts.staff + counts.sprint}</span>
      </div>
      <nav className="sidebar-nav">
        <button
          className={`sidebar-link ${route.name === 'dashboard' && route.filter === 'staff-aug' ? 'active' : ''}`}
          onClick={() => setRoute({ name: 'dashboard', filter: 'staff-aug' })}
        >
          <span className="link-active-bar"></span>
          <Ico.UserPlus />
          <span className="link-label">Staff Augmentation</span>
          <span className="count cobalt">{counts.staff}</span>
        </button>
        <button
          className={`sidebar-link ${route.name === 'dashboard' && route.filter === 'sprint' ? 'active' : ''}`}
          onClick={() => setRoute({ name: 'dashboard', filter: 'sprint' })}
        >
          <span className="link-active-bar"></span>
          <Ico.Bolt />
          <span className="link-label">Project Sprint</span>
          <span className="count gold">{counts.sprint}</span>
        </button>
      </nav>

      {/* SPACER */}
      <div style={{ flex: 1 }}></div>

      {/* BACKEND HEALTH STATUS */}
      <div
        className={`sidebar-status ${allOk ? 'ok' : aiOk || kvOk ? 'warn' : 'down'}`}
        title={
          health
            ? `Groq: ${aiOk ? 'OK' : 'sin key'} · KV: ${kvOk ? `${health.checks.kvLatencyMs}ms` : 'no configurado'}`
            : 'Cargando health…'
        }
      >
        <span className="status-dot"></span>
        <span className="status-text">{statusLabel}</span>
        <span className="status-meta">{statusMeta}</span>
      </div>

      {/* USER FOOTER */}
      <div
        className="sidebar-footer"
        onClick={() => onChangeUserName && onChangeUserName()}
        title="Cambiar nombre"
      >
        <div className="avatar-wrap">
          <div className="avatar">{(userName || '?').charAt(0).toUpperCase()}</div>
          <span className="presence-dot"></span>
        </div>
        <div className="who">
          <strong>{userName || 'Sin nombre'}</strong>
          <span>{userName ? 'Click para cambiar' : 'Click para identificarte'}</span>
        </div>
        <button
          className="user-menu-trigger"
          title="Cambiar nombre"
          onClick={(e) => {
            e.stopPropagation();
            onChangeUserName && onChangeUserName();
          }}
        >
          <Ico.More />
        </button>
      </div>
    </aside>
  );
}

// expose to other JSX files
window.NiuroUI = { Ico, StatusBadge, ModePill, Sidebar, NiuroMark };
