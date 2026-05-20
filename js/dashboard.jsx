/* global React */
const { useState, useEffect, useMemo, useRef, useCallback } = React;

// Identidad self-declared via localStorage (no auth real, solo atribución).
function getUserName() {
  try {
    return localStorage.getItem('niuro_user_name') || '';
  } catch {
    return '';
  }
}

const SORT_KEY = 'niuro_sort';
const COLS_KEY = 'niuro_cols';
function loadSort() {
  try {
    return JSON.parse(localStorage.getItem(SORT_KEY) || 'null');
  } catch {
    return null;
  }
}
function saveSort(s) {
  try {
    localStorage.setItem(SORT_KEY, JSON.stringify(s));
  } catch {}
}
function loadCols() {
  try {
    return JSON.parse(localStorage.getItem(COLS_KEY) || 'null');
  } catch {
    return null;
  }
}
function saveCols(c) {
  try {
    localStorage.setItem(COLS_KEY, JSON.stringify(c));
  } catch {}
}

const DAY = 86400000;

// Probabilidad de cierre por estado
const CLOSE_PROB = {
  draft: 10,
  sent: 30,
  'in-review': 50,
  negotiation: 70,
  signed: 100,
  lost: 0,
  archived: 0,
};

// Colores para estados en filtros
const STATUS_COLORS_FILTER = {
  draft: '#D97706',
  sent: '#2563EB',
  'in-review': '#4338CA',
  negotiation: '#7C3AED',
  signed: '#059669',
  lost: '#DC2626',
  archived: '#6B7280',
};

function relDate(iso) {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return iso;
  const diff = Date.now() - t;
  if (diff < 60_000) return 'ahora';
  if (diff < 3600_000) return `hace ${Math.round(diff / 60_000)} min`;
  if (diff < 86_400_000) return `hace ${Math.round(diff / 3600_000)} h`;
  if (diff < 7 * 86_400_000) return `hace ${Math.round(diff / 86_400_000)} d`;
  return new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' });
}

// Sparkline: array de números, devuelve <svg> path
function Sparkline({ data, width = 80, height = 24, color = 'var(--niuro-cobalt)' }) {
  if (!data || data.length < 2) return <svg width={width} height={height} />;
  const max = Math.max(...data, 1);
  const step = width / (data.length - 1);
  const path = data
    .map(
      (v, i) =>
        `${i === 0 ? 'M' : 'L'} ${(i * step).toFixed(1)} ${(height - (v / max) * (height - 4) - 2).toFixed(1)}`
    )
    .join(' ');
  const area = path + ` L ${width} ${height} L 0 ${height} Z`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="sparkline">
      <path d={area} fill={color} fillOpacity="0.10" stroke="none" />
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Buckets de 8 semanas: cuenta propuestas creadas por semana
function eightWeekBuckets(proposals, predicate) {
  const buckets = new Array(8).fill(0);
  const now = Date.now();
  (proposals || []).forEach((p) => {
    if (!predicate(p)) return;
    const t = new Date(p.createdAt || p.updatedAt || 0).getTime();
    if (!t) return;
    const weeksAgo = Math.floor((now - t) / (7 * DAY));
    if (weeksAgo >= 0 && weeksAgo < 8) buckets[7 - weeksAgo] += 1;
  });
  return buckets;
}

// Trend: compara últimas 4 semanas vs 4 anteriores
function trendArrow(buckets) {
  if (!buckets || buckets.length < 8) return null;
  const recent = buckets.slice(4).reduce((a, b) => a + b, 0);
  const prev = buckets.slice(0, 4).reduce((a, b) => a + b, 0);
  if (prev === 0 && recent === 0) return null;
  if (prev === 0) return { dir: 'up', label: '↑ nuevo' };
  const pct = Math.round(((recent - prev) / prev) * 100);
  if (Math.abs(pct) < 5) return null;
  return { dir: pct > 0 ? 'up' : 'down', label: `${pct > 0 ? '↑' : '↓'} ${Math.abs(pct)}%` };
}

// Dot de prioridad
function PriorityDot({ priority }) {
  const colors = { high: '#DC2626', medium: '#D97706', low: '#9CA3AF' };
  const labels = { high: 'Alta', medium: 'Media', low: 'Baja' };
  if (!priority || priority === 'none') return null;
  return (
    <span
      className="priority-dot"
      style={{ color: colors[priority] || '#9CA3AF' }}
      title={`Prioridad: ${labels[priority] || priority}`}
    >
      ●
    </span>
  );
}

// ============================================================
// FILTER DRAWER
// ============================================================
function FilterDrawer({ open, onClose, filters, setFilters, proposals }) {
  const { Ico } = window.NiuroUI;
  const statuses = Object.entries(window.STATUS_LABELS || {}).filter(([k]) => k !== 'archived');
  const authors = useMemo(
    () => [...new Set((proposals || []).map((p) => p.owner).filter(Boolean))].sort(),
    [proposals]
  );
  const countries = useMemo(
    () => [...new Set((proposals || []).map((p) => p.client?.country).filter(Boolean))].sort(),
    [proposals]
  );

  function toggleSet(key, val) {
    setFilters((prev) => {
      const next = new Set(prev[key]);
      if (next.has(val)) next.delete(val);
      else next.add(val);
      return { ...prev, [key]: next };
    });
  }

  function clearAll() {
    setFilters({
      statuses: new Set(),
      modes: new Set(),
      authors: new Set(),
      countries: new Set(),
      priorities: new Set(),
    });
  }

  if (!open) return null;

  return (
    <>
      <div className="filter-drawer-overlay" onClick={onClose} />
      <div className="filter-drawer">
        <div className="filter-drawer-header">
          <span className="filter-drawer-title">Filtros</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-ghost"
              style={{ fontSize: 12, padding: '4px 10px' }}
              onClick={clearAll}
            >
              Limpiar todo
            </button>
            <button className="icon-btn" onClick={onClose} title="Cerrar">
              <Ico.X />
            </button>
          </div>
        </div>

        {/* Estados */}
        <div className="filter-section">
          <div className="filter-section-label">Estado del pipeline</div>
          <div className="filter-check-group">
            {statuses.map(([k, v]) => (
              <label
                key={k}
                className={`filter-check-item ${filters.statuses.has(k) ? 'checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={filters.statuses.has(k)}
                  onChange={() => toggleSet('statuses', k)}
                />
                <span
                  className="filter-status-dot"
                  style={{ background: STATUS_COLORS_FILTER[k] || '#9CA3AF' }}
                />
                {v}
              </label>
            ))}
          </div>
        </div>

        {/* Modo */}
        <div className="filter-section">
          <div className="filter-section-label">Tipo de propuesta</div>
          <div className="filter-check-group">
            {[
              ['staff-aug', 'Staff Augmentation'],
              ['sprint', 'Project Sprint'],
            ].map(([k, v]) => (
              <label
                key={k}
                className={`filter-check-item ${filters.modes.has(k) ? 'checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={filters.modes.has(k)}
                  onChange={() => toggleSet('modes', k)}
                />
                {v}
              </label>
            ))}
          </div>
        </div>

        {/* Prioridad */}
        <div className="filter-section">
          <div className="filter-section-label">Prioridad</div>
          <div className="filter-check-group">
            {[
              ['high', '● Alta', '#DC2626'],
              ['medium', '● Media', '#D97706'],
              ['low', '● Baja', '#9CA3AF'],
              ['none', 'Sin asignar', '#9CA3AF'],
            ].map(([k, v, c]) => (
              <label
                key={k}
                className={`filter-check-item ${filters.priorities.has(k) ? 'checked' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={filters.priorities.has(k)}
                  onChange={() => toggleSet('priorities', k)}
                />
                <span
                  style={{
                    color: c,
                    fontWeight: k !== 'none' ? 600 : 400,
                    fontSize: k !== 'none' ? 11 : 13,
                  }}
                >
                  {v}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* Autor */}
        {authors.length > 0 && (
          <div className="filter-section">
            <div className="filter-section-label">Autor</div>
            <div className="filter-check-group">
              {authors.map((a) => (
                <label
                  key={a}
                  className={`filter-check-item ${filters.authors.has(a) ? 'checked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={filters.authors.has(a)}
                    onChange={() => toggleSet('authors', a)}
                  />
                  {a}
                </label>
              ))}
            </div>
          </div>
        )}

        {/* País */}
        {countries.length > 0 && (
          <div className="filter-section">
            <div className="filter-section-label">País</div>
            <div className="filter-check-group">
              {countries.map((c) => (
                <label
                  key={c}
                  className={`filter-check-item ${filters.countries.has(c) ? 'checked' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={filters.countries.has(c)}
                    onChange={() => toggleSet('countries', c)}
                  />
                  {c}
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// ============================================================
// COLUMN TOGGLE POPOVER
// ============================================================
function ColToggle({ visibleCols, setVisibleCols }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const cols = [
    { key: 'probability', label: 'Probabilidad' },
    { key: 'country', label: 'País' },
    { key: 'priority', label: 'Prioridad' },
  ];

  return (
    <div className="col-toggle-wrap" ref={ref}>
      <button
        className="btn btn-ghost"
        style={{ fontSize: 12, gap: 6 }}
        onClick={() => setOpen((o) => !o)}
      >
        Columnas <span style={{ opacity: 0.5 }}>▾</span>
      </button>
      {open && (
        <div className="col-toggle-popover">
          {cols.map((c) => (
            <label key={c.key} className="col-toggle-item">
              <input
                type="checkbox"
                checked={!!visibleCols[c.key]}
                onChange={() => {
                  const next = { ...visibleCols, [c.key]: !visibleCols[c.key] };
                  setVisibleCols(next);
                  saveCols(next);
                }}
              />
              {c.label}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// STATUS SUBMENU en row actions
// ============================================================
function RowMenu({ p, onOpen, onStatusChange, onPriorityChange, onArchive, onDelete }) {
  const [sub, setSub] = useState(null); // 'status' | 'priority' | null
  const Labels = window.STATUS_LABELS || {};

  return (
    <div className="prop-menu" onClick={(e) => e.stopPropagation()}>
      <button
        className="prop-menu-item"
        onClick={() => {
          onOpen();
          setSub(null);
        }}
      >
        Abrir
      </button>
      <div
        className="prop-menu-item has-sub"
        onMouseEnter={() => setSub('status')}
        onMouseLeave={() => setSub(null)}
      >
        Cambiar estado ›
        {sub === 'status' && (
          <div className="prop-submenu">
            {Object.entries(Labels)
              .filter(([k]) => k !== 'archived')
              .map(([k, v]) => (
                <button
                  key={k}
                  className={`prop-menu-item ${p.status === k ? 'active' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onStatusChange(k);
                  }}
                >
                  <span
                    className="submenu-dot"
                    style={{ background: STATUS_COLORS_FILTER[k] || '#9CA3AF' }}
                  />
                  {v}
                </button>
              ))}
          </div>
        )}
      </div>
      <div
        className="prop-menu-item has-sub"
        onMouseEnter={() => setSub('priority')}
        onMouseLeave={() => setSub(null)}
      >
        Prioridad ›
        {sub === 'priority' && (
          <div className="prop-submenu">
            {[
              ['high', '● Alta', '#DC2626'],
              ['medium', '● Media', '#D97706'],
              ['low', '● Baja', '#9CA3AF'],
            ].map(([k, v, c]) => (
              <button
                key={k}
                className={`prop-menu-item ${p.priority === k ? 'active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onPriorityChange(k);
                }}
              >
                <span style={{ color: c, marginRight: 6, fontWeight: 600 }}>{v}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      {p.status !== 'archived' && onArchive && (
        <button
          className="prop-menu-item"
          onClick={(e) => {
            e.stopPropagation();
            onArchive();
          }}
        >
          Archivar
        </button>
      )}
      <button
        className="prop-menu-item danger"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
      >
        Borrar
      </button>
    </div>
  );
}

// ============================================================
// DASHBOARD PRINCIPAL
// ============================================================
function Dashboard({ proposals, setRoute, initialFilter, loading, onDelete, onArchive, onSave }) {
  const { Ico, StatusBadge, ModePill } = window.NiuroUI;
  const FX = window.NiuroFX;
  const Views = window.NiuroSavedViews;
  const ActivityFeed = window.NiuroActivityFeed;
  const userName = getUserName();

  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState(initialFilter || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [view, setView] = useState('all');
  const [sort, setSort] = useState(loadSort() || { col: 'updated', dir: 'desc' });
  const [openMenuId, setOpenMenuId] = useState(null);
  const [selected, setSelected] = useState(new Set());
  const [activityOpen, setActivityOpen] = useState(false);
  const [activeStat, setActiveStat] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState({
    statuses: new Set(),
    modes: new Set(),
    authors: new Set(),
    countries: new Set(),
    priorities: new Set(),
  });
  const [visibleCols, setVisibleCols] = useState(
    loadCols() || { probability: true, country: true, priority: false }
  );
  const tableRef = useRef(null);

  // Helper para toggle individual en el drawer
  function toggleFilterItem(key, val) {
    setFilters((prev) => {
      const next = new Set(prev[key]);
      if (next.has(val)) next.delete(val);
      else next.add(val);
      return { ...prev, [key]: next };
    });
  }

  function clearAllFilters() {
    setFilters({
      statuses: new Set(),
      modes: new Set(),
      authors: new Set(),
      countries: new Set(),
      priorities: new Set(),
    });
    setModeFilter('all');
    setStatusFilter('all');
    setQuery('');
    setActiveStat(null);
  }

  // hasAnyFilter se define después de activeFilterCount (ver abajo)

  // Cerrar menús al hacer click fuera
  useEffect(() => {
    function handler() {
      setOpenMenuId(null);
    }
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  // ============================================================
  // Conteo de filtros activos
  // ============================================================
  const activeFilterCount = [
    filters.statuses,
    filters.modes,
    filters.authors,
    filters.countries,
    filters.priorities,
  ].filter((s) => s.size > 0).length;
  const hasAnyFilter =
    activeFilterCount > 0 ||
    modeFilter !== 'all' ||
    statusFilter !== 'all' ||
    !!query ||
    !!activeStat;

  // ============================================================
  // Filtros + sort
  // ============================================================
  const filtered = useMemo(() => {
    let base = proposals;
    // Excluir archivadas a menos que statusFilter === 'archived' o filtro activo
    if (statusFilter !== 'archived' && !filters.statuses.has('archived')) {
      base = base.filter((p) => p.status !== 'archived');
    }

    // Saved view
    const viewDef = (Views?.BUILTIN || []).find((v) => v.id === view);
    if (viewDef) base = Views.apply(viewDef, base, { userName });

    // Drill-down stat
    if (activeStat === 'pipeline')
      base = base.filter(
        (p) =>
          p.status === 'draft' ||
          p.status === 'sent' ||
          p.status === 'in-review' ||
          p.status === 'negotiation'
      );
    else if (activeStat === 'signed') base = base.filter((p) => p.status === 'signed');
    else if (activeStat === 'week') {
      const cutoff = Date.now() - 7 * DAY;
      base = base.filter((p) => new Date(p.updatedAt || p.createdAt || 0).getTime() > cutoff);
    } else if (activeStat === 'mrr') {
      base = base.filter(
        (p) => p.mode === 'staff-aug' && p.status !== 'lost' && p.status !== 'archived'
      );
    } else if (activeStat === 'winloss') {
      base = base.filter((p) => p.status === 'signed' || p.status === 'lost');
    }

    let result = base.filter((p) => {
      if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (query) {
        const q = query.toLowerCase();
        const hay = [
          p.client?.name,
          p.client?.industry,
          p.client?.country,
          p.title,
          p.role,
          p.owner,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      // Filtros avanzados
      if (filters.statuses.size > 0 && !filters.statuses.has(p.status)) return false;
      if (filters.modes.size > 0 && !filters.modes.has(p.mode)) return false;
      if (filters.authors.size > 0 && !filters.authors.has(p.owner)) return false;
      if (filters.countries.size > 0 && !filters.countries.has(p.client?.country)) return false;
      if (filters.priorities.size > 0 && !filters.priorities.has(p.priority || 'none'))
        return false;
      return true;
    });

    // Sort
    const { col, dir } = sort;
    const mult = dir === 'asc' ? 1 : -1;
    result = [...result].sort((a, b) => {
      let av, bv;
      if (col === 'cliente') {
        av = a.client?.name || '';
        bv = b.client?.name || '';
        return av.localeCompare(bv) * mult;
      }
      if (col === 'autor') {
        av = a.owner || '';
        bv = b.owner || '';
        return av.localeCompare(bv) * mult;
      }
      if (col === 'valor') {
        av = FX?.proposalToUSD(a) || 0;
        bv = FX?.proposalToUSD(b) || 0;
        return (av - bv) * mult;
      }
      if (col === 'prob') {
        av = CLOSE_PROB[a.status] || 0;
        bv = CLOSE_PROB[b.status] || 0;
        return (av - bv) * mult;
      }
      if (col === 'priority') {
        const ord = { high: 3, medium: 2, low: 1 };
        av = ord[a.priority] || 0;
        bv = ord[b.priority] || 0;
        return (av - bv) * mult;
      }
      if (col === 'updated') {
        av = a.updatedAt || a.createdAt || '';
        bv = b.updatedAt || b.createdAt || '';
        return av.localeCompare(bv) * mult;
      }
      return 0;
    });
    return result;
  }, [
    proposals,
    modeFilter,
    statusFilter,
    view,
    query,
    sort,
    activeStat,
    filters,
    userName,
    Views,
    FX,
  ]);

  // ============================================================
  // Stats reales — 6 KPIs
  // ============================================================
  const stats = useMemo(() => {
    const active = proposals.filter((p) => p.status !== 'archived');
    const pipeline = active.filter((p) =>
      ['draft', 'sent', 'in-review', 'negotiation'].includes(p.status)
    );
    const signed = active.filter((p) => p.status === 'signed');
    const lost = active.filter((p) => p.status === 'lost');
    const sent90 = active.filter((p) => {
      const t = new Date(p.updatedAt || p.createdAt || 0).getTime();
      if (!t) return false;
      return (
        Date.now() - t < 90 * DAY &&
        ['sent', 'in-review', 'negotiation', 'signed'].includes(p.status)
      );
    });
    const signed90 = active.filter((p) => {
      const t = new Date(p.updatedAt || p.createdAt || 0).getTime();
      return t && Date.now() - t < 90 * DAY && p.status === 'signed';
    });
    const weekCount = active.filter((p) => {
      const t = new Date(p.updatedAt || p.createdAt || 0).getTime();
      return t && Date.now() - t < 7 * DAY;
    }).length;
    const pipelineUSD = pipeline.reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
    const signedUSD = signed.reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
    const avgTicket = signed.length ? signedUSD / signed.length : 0;
    const conv = sent90.length >= 3 ? signed90.length / sent90.length : null;

    // MRR activo (staff-aug activas, valor mensual = anual / 12)
    const mrrActive = active.filter(
      (p) => p.mode === 'staff-aug' && !['lost', 'archived'].includes(p.status)
    );
    const mrrUSD = mrrActive.reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0) / 12, 0);

    // Win/Loss ratio
    const closedCount = signed.length + lost.length;
    const winRate = closedCount > 0 ? signed.length / closedCount : null;

    // Forecast ponderado
    const forecast = pipeline.reduce((acc, p) => {
      return acc + ((FX?.proposalToUSD(p) || 0) * (CLOSE_PROB[p.status] || 10)) / 100;
    }, 0);

    // Sparklines
    const sparkPipeline = eightWeekBuckets(active, (p) =>
      ['draft', 'sent', 'in-review', 'negotiation'].includes(p.status)
    );
    const sparkSigned = eightWeekBuckets(active, (p) => p.status === 'signed');
    const sparkWeek = eightWeekBuckets(active, () => true);
    const sparkMrr = eightWeekBuckets(
      active,
      (p) => p.mode === 'staff-aug' && !['lost', 'archived'].includes(p.status)
    );
    const sparkWin = eightWeekBuckets(active, (p) => p.status === 'signed' || p.status === 'lost');

    return {
      pipelineUSD,
      pipelineCount: pipeline.length,
      signedUSD,
      signedCount: signed.length,
      lostCount: lost.length,
      avgTicket,
      conv,
      sent90Count: sent90.length,
      weekCount,
      mrrUSD,
      mrrCount: mrrActive.length,
      winRate,
      closedCount,
      forecast,
      sparkPipeline,
      sparkSigned,
      sparkWeek,
      sparkMrr,
      sparkWin,
    };
  }, [proposals, FX]);

  // ============================================================
  // Greeting dinámico
  // ============================================================
  function greeting() {
    const name = userName ? userName.split(' ')[0] : 'equipo';
    if (proposals.length === 0) return [`Hola ${name}`, 'arranquemos la primera propuesta.'];
    if (stats.pipelineCount === 0)
      return [`Hola ${name}`, 'no hay propuestas activas ahora mismo.'];
    if (stats.pipelineCount === 1) return [`Hola ${name}`, 'hay 1 propuesta en juego.'];
    return [`Hola ${name}`, `hay ${stats.pipelineCount} propuestas en juego.`];
  }
  const [g1, g2] = greeting();

  function toggleSort(col) {
    setSort((prev) => {
      const next =
        prev.col === col ? { col, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { col, dir: 'desc' };
      saveSort(next);
      return next;
    });
  }

  function sortIndicator(col) {
    if (sort.col !== col) return <span className="sort-ind">↕</span>;
    return <span className="sort-ind active">{sort.dir === 'asc' ? '↑' : '↓'}</span>;
  }

  function clickStat(key) {
    setActiveStat((prev) => (prev === key ? null : key));
    setTimeout(() => tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
  }

  // Bulk select
  const visibleIds = filtered.map((p) => p.id);
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  function toggleSelectAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(visibleIds));
  }
  function toggleSelect(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  async function bulkArchive() {
    if (!confirm(`¿Archivar ${selected.size} propuesta(s)?`)) return;
    for (const id of selected) {
      const p = proposals.find((x) => x.id === id);
      if (p && onArchive) await onArchive({ ...p, status: 'archived' });
    }
    setSelected(new Set());
  }
  async function bulkDelete() {
    if (!confirm(`¿Borrar ${selected.size} propuesta(s)? Esta acción no se puede deshacer.`))
      return;
    for (const id of selected) {
      if (onDelete) await onDelete(id, /* skipConfirm */ true);
    }
    setSelected(new Set());
  }

  // Quick status change from row menu (without opening builder)
  async function handleStatusChange(p, newStatus) {
    setOpenMenuId(null);
    if (onSave) await onSave({ ...p, status: newStatus, updatedAt: new Date().toISOString() });
  }

  // Quick priority change from row menu
  async function handlePriorityChange(p, newPriority) {
    setOpenMenuId(null);
    if (onSave) await onSave({ ...p, priority: newPriority, updatedAt: new Date().toISOString() });
  }

  const activityCount = ActivityFeed ? ActivityFeed.countLastDay(proposals) : 0;

  return (
    <>
      <div className="dash-hero">
        <div>
          <div className="eyebrow-line">workspace compartido</div>
          <h1 className="greeting">
            {g1}, <em>{g2}</em>
          </h1>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {ActivityFeed && (
            <button className="btn btn-ghost btn-sm" onClick={() => setActivityOpen(true)}>
              Actividad
              {activityCount > 0 ? <span className="activity-badge">{activityCount}</span> : null}
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={() => setRoute({ name: 'analytics' })}>
            <Ico.BarChart /> Analíticas
          </button>
          <button className="btn btn-primary" onClick={() => setRoute({ name: 'new' })}>
            <Ico.Plus /> Nueva propuesta <kbd className="kbd-hint">N</kbd>
          </button>
        </div>
      </div>

      {/* ============== STATS — 6 KPIs con sparklines ============== */}
      <div className="dash-stats dash-stats-6">
        {/* 1. Pipeline activo */}
        <button
          className={`stat clickable ${activeStat === 'pipeline' ? 'active' : ''}`}
          onClick={() => clickStat('pipeline')}
          title="Click para filtrar la tabla"
        >
          <div className="stat-label">Pipeline activo</div>
          <div className="stat-value">{FX?.formatUSD(stats.pipelineUSD) || '$0'}</div>
          <Sparkline data={stats.sparkPipeline} color="var(--niuro-cobalt)" />
          <div className="stat-foot">
            {stats.pipelineCount} {stats.pipelineCount === 1 ? 'propuesta' : 'propuestas'}
            {stats.forecast > 0 && (
              <span className="stat-foot-sub"> · forecast {FX?.formatUSD(stats.forecast)}</span>
            )}
          </div>
        </button>

        {/* 2. Conversion rate */}
        <button
          className={`stat clickable ${activeStat === 'conv' ? 'active' : ''}`}
          disabled={stats.sent90Count === 0}
          title="Últimos 90 días"
        >
          <div className="stat-label">Conversion rate</div>
          <div className="stat-value">
            {stats.conv == null ? '—' : `${Math.round(stats.conv * 100)}%`}
          </div>
          <Sparkline data={stats.sparkSigned} color="var(--niuro-green, #0E9F6E)" />
          <div className="stat-foot">
            {stats.sent90Count >= 3
              ? `${stats.sent90Count} propuestas 90d`
              : 'Muestra insuficiente (<3)'}
          </div>
        </button>

        {/* 3. MRR activo (staff-aug) */}
        <button
          className={`stat clickable ${activeStat === 'mrr' ? 'active' : ''}`}
          onClick={() => clickStat('mrr')}
          title="MRR de contratos staff-aug activos"
        >
          <div className="stat-label">MRR activo</div>
          <div className="stat-value">{stats.mrrCount > 0 ? FX?.formatUSD(stats.mrrUSD) : '—'}</div>
          <Sparkline data={stats.sparkMrr} color="var(--niuro-gold)" />
          <div className="stat-foot">
            {stats.mrrCount > 0
              ? `${stats.mrrCount} staff-aug activo${stats.mrrCount !== 1 ? 's' : ''}`
              : 'Sin staff-aug activo'}
          </div>
        </button>

        {/* 4. Avg ticket firmado */}
        <button
          className={`stat clickable ${activeStat === 'signed' ? 'active' : ''}`}
          onClick={() => clickStat('signed')}
          disabled={stats.signedCount === 0}
        >
          <div className="stat-label">Avg ticket firmado</div>
          <div className="stat-value">
            {stats.signedCount > 0 ? FX?.formatUSD(stats.avgTicket) : '—'}
          </div>
          <Sparkline data={stats.sparkSigned} color="var(--niuro-gold)" />
          <div className="stat-foot">
            {stats.signedCount} {stats.signedCount === 1 ? 'firmada' : 'firmadas'}
          </div>
        </button>

        {/* 5. Win/Loss ratio */}
        <button
          className={`stat clickable ${activeStat === 'winloss' ? 'active' : ''}`}
          onClick={() => stats.closedCount > 0 && clickStat('winloss')}
          disabled={stats.closedCount === 0}
          title="Propuestas firmadas sobre total cerradas"
        >
          <div className="stat-label">Win rate</div>
          <div className="stat-value">
            {stats.winRate == null ? '—' : `${Math.round(stats.winRate * 100)}%`}
          </div>
          <Sparkline data={stats.sparkWin} color="#059669" />
          <div className="stat-foot">
            {stats.closedCount > 0
              ? `${stats.signedCount}↑ · ${stats.lostCount}↓ cerradas`
              : 'Sin propuestas cerradas'}
          </div>
        </button>

        {/* 6. Esta semana */}
        <button
          className={`stat clickable ${activeStat === 'week' ? 'active' : ''}`}
          onClick={() => clickStat('week')}
        >
          <div className="stat-label">Esta semana</div>
          <div className="stat-value">{stats.weekCount}</div>
          <Sparkline data={stats.sparkWeek} color="var(--niuro-warm-gray)" />
          <div className="stat-foot">Tocadas últimos 7d</div>
        </button>
      </div>

      {/* ============== Active stat banner ============== */}
      {activeStat && (
        <div className="drill-banner">
          <span>
            Filtrando:{' '}
            <strong>
              {activeStat === 'pipeline'
                ? 'pipeline activo'
                : activeStat === 'signed'
                  ? 'firmadas'
                  : activeStat === 'week'
                    ? 'última semana'
                    : activeStat === 'mrr'
                      ? 'staff-aug activas (MRR)'
                      : activeStat === 'winloss'
                        ? 'propuestas cerradas'
                        : activeStat}
            </strong>
          </span>
          <button onClick={() => setActiveStat(null)}>Limpiar</button>
        </div>
      )}

      {/* ============== View tabs + toolbar (una sola fila limpia) ============== */}
      <div className="dash-toolbar">
        {/* Izquierda: view tabs */}
        <div className="view-tabs">
          {(Views?.BUILTIN || []).map((v) => (
            <button
              key={v.id}
              className={`view-tab ${view === v.id ? 'active' : ''}`}
              onClick={() => setView(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>

        {/* Derecha: search + actions */}
        <div className="toolbar-actions">
          <div className="toolbar-search">
            <Ico.Search />
            <input placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} />
            {query && (
              <button className="search-clear" onClick={() => setQuery('')} title="Limpiar">
                <Ico.X />
              </button>
            )}
          </div>
          <button
            className={`toolbar-btn ${activeFilterCount > 0 ? 'toolbar-btn-active' : ''}`}
            onClick={() => setFilterOpen((o) => !o)}
            title="Filtros avanzados"
          >
            <Ico.Filter />
            Filtrar
            {activeFilterCount > 0 && <span className="toolbar-badge">{activeFilterCount}</span>}
          </button>
          <ColToggle visibleCols={visibleCols} setVisibleCols={setVisibleCols} />
        </div>
      </div>

      {/* ============== Active filter pills — solo si hay algo activo ============== */}
      {hasAnyFilter && (
        <div className="active-filter-row">
          {activeStat && (
            <span className="afp afp-stat">
              {activeStat === 'pipeline'
                ? 'Pipeline activo'
                : activeStat === 'signed'
                  ? 'Firmadas'
                  : activeStat === 'week'
                    ? 'Esta semana'
                    : activeStat === 'mrr'
                      ? 'Staff-aug MRR'
                      : 'Cerradas'}
              <button onClick={() => setActiveStat(null)}>×</button>
            </span>
          )}
          {modeFilter !== 'all' && (
            <span className="afp">
              {modeFilter === 'staff-aug' ? 'Staff Aug' : 'Sprint'}
              <button onClick={() => setModeFilter('all')}>×</button>
            </span>
          )}
          {statusFilter !== 'all' && (
            <span className="afp">
              <span
                className="afp-dot"
                style={{ background: STATUS_COLORS_FILTER[statusFilter] || '#9CA3AF' }}
              />
              {window.STATUS_LABELS?.[statusFilter] || statusFilter}
              <button onClick={() => setStatusFilter('all')}>×</button>
            </span>
          )}
          {[...filters.statuses].map((s) => (
            <span key={s} className="afp">
              <span
                className="afp-dot"
                style={{ background: STATUS_COLORS_FILTER[s] || '#9CA3AF' }}
              />
              {window.STATUS_LABELS?.[s] || s}
              <button onClick={() => toggleFilterItem('statuses', s)}>×</button>
            </span>
          ))}
          {[...filters.modes].map((m) => (
            <span key={m} className="afp">
              {m === 'staff-aug' ? 'Staff Aug' : 'Sprint'}
              <button onClick={() => toggleFilterItem('modes', m)}>×</button>
            </span>
          ))}
          {[...filters.authors].map((a) => (
            <span key={a} className="afp">
              {a}
              <button onClick={() => toggleFilterItem('authors', a)}>×</button>
            </span>
          ))}
          {[...filters.priorities].map((p) => (
            <span key={p} className="afp">
              {p === 'high'
                ? '● Alta'
                : p === 'medium'
                  ? '● Media'
                  : p === 'low'
                    ? '● Baja'
                    : 'Sin prioridad'}
              <button onClick={() => toggleFilterItem('priorities', p)}>×</button>
            </span>
          ))}
          {query && (
            <span className="afp afp-query">
              "{query}"<button onClick={() => setQuery('')}>×</button>
            </span>
          )}
          <button className="afp-clear" onClick={clearAllFilters}>
            Limpiar todo
          </button>
        </div>
      )}

      {/* Filter drawer */}
      <FilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        setFilters={setFilters}
        proposals={proposals}
      />

      {/* ============== Tabla mejorada ============== */}
      <div className="prop-table" ref={tableRef}>
        <div className="prop-row header">
          <div className="col-client">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleSelectAll}
              title="Seleccionar todas"
            />
            <button
              className="col-sort"
              onClick={() => toggleSort('cliente')}
              style={{ marginLeft: 8 }}
            >
              Cliente {sortIndicator('cliente')}
            </button>
          </div>
          <div>Tipo</div>
          <div>
            <button className="col-sort" onClick={() => toggleSort('status')}>
              Estado {sortIndicator('status')}
            </button>
          </div>
          <div style={{ textAlign: 'right' }}>
            <button className="col-sort" onClick={() => toggleSort('valor')}>
              Valor {sortIndicator('valor')}
            </button>
          </div>
          {visibleCols.priority && (
            <div>
              <button className="col-sort" onClick={() => toggleSort('priority')}>
                Prioridad {sortIndicator('priority')}
              </button>
            </div>
          )}
          <div>
            <button className="col-sort" onClick={() => toggleSort('updated')}>
              Actualización {sortIndicator('updated')}
            </button>
          </div>
          <div></div>
        </div>

        {loading ? (
          [0, 1, 2].map((i) => (
            <div key={i} className="prop-row skeleton">
              <div>
                <div className="sk sk-circle" />
                <div className="sk sk-line" style={{ width: '60%' }} />
              </div>
              <div>
                <div className="sk sk-pill" />
              </div>
              <div>
                <div className="sk sk-pill" />
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="sk sk-line" style={{ width: 60, marginLeft: 'auto' }} />
              </div>
              {visibleCols.priority && (
                <div>
                  <div className="sk sk-pill" style={{ width: 40 }} />
                </div>
              )}
              <div>
                <div className="sk sk-line" style={{ width: '80%' }} />
              </div>
              <div></div>
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="empty">
            <div>
              <Ico.FileText />
            </div>
            {proposals.length === 0 ? (
              <>
                <strong>Aún no hay propuestas en el equipo.</strong>
                <p style={{ margin: '6px 0 14px', fontSize: 13 }}>
                  Pega tu primera transcripción y la IA arma toda la propuesta en 30 segundos.
                </p>
                <button className="btn btn-primary" onClick={() => setRoute({ name: 'new' })}>
                  <Ico.Plus /> Crear primera propuesta
                </button>
              </>
            ) : (
              <>
                <strong>No hay propuestas con esos filtros.</strong>
                <p style={{ margin: '6px 0 0', fontSize: 13 }}>
                  Cambia los filtros, la vista guardada o la búsqueda arriba.
                </p>
                {activeFilterCount > 0 && (
                  <button
                    className="btn btn-ghost"
                    style={{ marginTop: 10 }}
                    onClick={() =>
                      setFilters({
                        statuses: new Set(),
                        modes: new Set(),
                        authors: new Set(),
                        countries: new Set(),
                        priorities: new Set(),
                      })
                    }
                  >
                    Limpiar {activeFilterCount} filtro{activeFilterCount !== 1 ? 's' : ''}
                  </button>
                )}
              </>
            )}
          </div>
        ) : (
          filtered.map((p) => (
            <div
              key={p.id}
              className={`prop-row ${selected.has(p.id) ? 'selected' : ''}`}
              onClick={() => setRoute({ name: 'builder', proposalId: p.id })}
            >
              {/* Cliente */}
              <div className="prop-client col-client">
                <input
                  type="checkbox"
                  checked={selected.has(p.id)}
                  onChange={() => toggleSelect(p.id)}
                  onClick={(e) => e.stopPropagation()}
                />
                <div
                  className="prop-logo"
                  style={{
                    background: (p.client?.logoColor || '#3B5FE5') + '22',
                    color: p.client?.logoColor || '#3B5FE5',
                  }}
                >
                  {p.client?.initial || (p.client?.name || '?').charAt(0).toUpperCase()}
                </div>
                <div className="prop-info">
                  <div className="prop-name">{p.client?.name || 'Sin cliente'}</div>
                  <div className="prop-meta">
                    {p.title || p.role || 'Sin título'}
                    {p.client?.industry ? ` · ${p.client.industry}` : ''}
                    {visibleCols.country && p.client?.country ? (
                      <span className="prop-country"> · {p.client.country}</span>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Tipo */}
              <div>
                <ModePill mode={p.mode} dense />
              </div>

              {/* Estado */}
              <div className="col-status">
                <StatusBadge status={p.status} />
                {visibleCols.probability &&
                  CLOSE_PROB[p.status] > 0 &&
                  CLOSE_PROB[p.status] < 100 && (
                    <span className="prob-badge" title="Probabilidad estimada de cierre">
                      {CLOSE_PROB[p.status]}%
                    </span>
                  )}
              </div>

              {/* Valor */}
              <div className="prop-value">
                <span className="prop-value-amount">
                  {FX?.formatUSD(FX.proposalToUSD(p)) || '—'}
                </span>
                <span className="prop-value-label">
                  {p.mode === 'sprint' ? 'total' : '/mes × 12'}
                </span>
              </div>

              {/* Prioridad (columna opcional) */}
              {visibleCols.priority && (
                <div className="col-priority">
                  <PriorityDot priority={p.priority} />
                </div>
              )}

              {/* Última actualización */}
              <div className="prop-date">
                <div className="prop-author">{p.owner || 'Anónimo'}</div>
                <div className="prop-date-ago" title={p.updatedAt}>
                  {relDate(p.updatedAt || p.createdAt)}
                </div>
              </div>

              {/* Acciones */}
              <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                <button
                  className="icon-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuId(openMenuId === p.id ? null : p.id);
                  }}
                >
                  <Ico.More />
                </button>
                {openMenuId === p.id && (
                  <RowMenu
                    p={p}
                    onOpen={() => {
                      setOpenMenuId(null);
                      setRoute({ name: 'builder', proposalId: p.id });
                    }}
                    onStatusChange={(s) => handleStatusChange(p, s)}
                    onPriorityChange={(pr) => handlePriorityChange(p, pr)}
                    onArchive={() => {
                      setOpenMenuId(null);
                      onArchive && onArchive({ ...p, status: 'archived' });
                    }}
                    onDelete={() => {
                      setOpenMenuId(null);
                      onDelete && onDelete(p.id);
                    }}
                  />
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ============== Bulk action bar ============== */}
      {selected.size > 0 && (
        <div className="bulk-bar">
          <strong>{selected.size}</strong> seleccionada{selected.size > 1 ? 's' : ''}
          {onArchive && <button onClick={bulkArchive}>Archivar</button>}
          <button onClick={bulkDelete} className="danger">
            Borrar
          </button>
          <button className="ghost" onClick={() => setSelected(new Set())}>
            Cancelar
          </button>
        </div>
      )}

      {/* ============== Activity drawer ============== */}
      {ActivityFeed && (
        <ActivityFeed
          open={activityOpen}
          onClose={() => setActivityOpen(false)}
          proposals={proposals}
          setRoute={setRoute}
        />
      )}
    </>
  );
}

window.NiuroDashboard = Dashboard;
