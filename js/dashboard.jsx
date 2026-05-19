/* global React */
const { useState, useEffect, useMemo, useRef } = React;

function getUserName() {
  try { return localStorage.getItem('niuro_user_name') || ''; } catch { return ''; }
}

const SORT_KEY = 'niuro_sort';
function loadSort() {
  try { return JSON.parse(localStorage.getItem(SORT_KEY) || 'null'); } catch { return null; }
}
function saveSort(s) {
  try { localStorage.setItem(SORT_KEY, JSON.stringify(s)); } catch {}
}

const DAY = 86400000;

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
  const path = data.map((v, i) => `${i === 0 ? 'M' : 'L'} ${(i * step).toFixed(1)} ${(height - (v / max) * (height - 4) - 2).toFixed(1)}`).join(' ');
  const area = path + ` L ${width} ${height} L 0 ${height} Z`;
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="sparkline">
      <path d={area} fill={color} fillOpacity="0.10" stroke="none" />
      <path d={path} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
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

function Dashboard({ proposals, setRoute, initialFilter, loading, onDelete, onArchive }) {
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
  const [activeStat, setActiveStat] = useState(null); // drill-down
  const tableRef = useRef(null);

  // ============================================================
  // Filtros + sort
  // ============================================================
  const filtered = useMemo(() => {
    // Excluir archivadas a menos que statusFilter === 'archived'
    let base = proposals;
    if (statusFilter !== 'archived') base = base.filter((p) => p.status !== 'archived');

    // Aplicar saved view
    const viewDef = (Views?.BUILTIN || []).find((v) => v.id === view);
    if (viewDef) base = Views.apply(viewDef, base, { userName });

    // Drill-down stat overrides
    if (activeStat === 'pipeline') base = base.filter((p) => p.status === 'draft' || p.status === 'sent');
    else if (activeStat === 'signed') base = base.filter((p) => p.status === 'signed');
    else if (activeStat === 'week') {
      const cutoff = Date.now() - 7 * DAY;
      base = base.filter((p) => new Date(p.updatedAt || p.createdAt || 0).getTime() > cutoff);
    }

    let result = base.filter((p) => {
      if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (query) {
        const q = query.toLowerCase();
        const hay = [p.client?.name, p.client?.industry, p.title, p.role, p.owner].filter(Boolean).join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Sort
    const { col, dir } = sort;
    const mult = dir === 'asc' ? 1 : -1;
    result = [...result].sort((a, b) => {
      let av, bv;
      if (col === 'cliente') { av = a.client?.name || ''; bv = b.client?.name || ''; return av.localeCompare(bv) * mult; }
      if (col === 'autor') { av = a.owner || ''; bv = b.owner || ''; return av.localeCompare(bv) * mult; }
      if (col === 'valor') { av = FX?.proposalToUSD(a) || 0; bv = FX?.proposalToUSD(b) || 0; return (av - bv) * mult; }
      if (col === 'updated') { av = a.updatedAt || a.createdAt || ''; bv = b.updatedAt || b.createdAt || ''; return av.localeCompare(bv) * mult; }
      return 0;
    });
    return result;
  }, [proposals, modeFilter, statusFilter, view, query, sort, activeStat, userName, Views, FX]);

  // ============================================================
  // Stats reales con drill-down
  // ============================================================
  const stats = useMemo(() => {
    const active = proposals.filter((p) => p.status !== 'archived');
    const pipeline = active.filter((p) => p.status === 'draft' || p.status === 'sent');
    const signed = active.filter((p) => p.status === 'signed');
    const sent90 = active.filter((p) => {
      const t = new Date(p.updatedAt || p.createdAt || 0).getTime();
      if (!t) return false;
      return Date.now() - t < 90 * DAY && (p.status === 'sent' || p.status === 'signed');
    });
    const signed90 = sent90.filter((p) => p.status === 'signed');
    const weekCount = active.filter((p) => {
      const t = new Date(p.updatedAt || p.createdAt || 0).getTime();
      return t && (Date.now() - t < 7 * DAY);
    }).length;
    const pipelineUSD = pipeline.reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
    const signedUSD = signed.reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
    const avgTicket = signed.length ? signedUSD / signed.length : 0;
    const conv = sent90.length >= 3 ? (signed90.length / sent90.length) : null;
    return {
      pipelineUSD, pipelineCount: pipeline.length,
      signedUSD, signedCount: signed.length, avgTicket,
      conv, sent90Count: sent90.length,
      weekCount,
      sparkPipeline: eightWeekBuckets(active, (p) => p.status === 'draft' || p.status === 'sent'),
      sparkSigned: eightWeekBuckets(active, (p) => p.status === 'signed'),
      sparkWeek: eightWeekBuckets(active, () => true),
    };
  }, [proposals, FX]);

  // ============================================================
  // Greeting dinámico
  // ============================================================
  function greeting() {
    const name = userName ? userName.split(' ')[0] : 'equipo';
    if (proposals.length === 0) return [`Hola ${name}`, 'arranquemos la primera propuesta.'];
    if (stats.pipelineCount === 0) return [`Hola ${name}`, 'no hay propuestas activas ahora mismo.'];
    if (stats.pipelineCount === 1) return [`Hola ${name}`, 'hay 1 propuesta en juego.'];
    return [`Hola ${name}`, `hay ${stats.pipelineCount} propuestas en juego.`];
  }
  const [g1, g2] = greeting();

  function toggleSort(col) {
    setSort((prev) => {
      const next = prev.col === col
        ? { col, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { col, dir: 'desc' };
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

  // Bulk select helpers
  const visibleIds = filtered.map((p) => p.id);
  const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
  function toggleSelectAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(visibleIds));
  }
  function toggleSelect(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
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
    if (!confirm(`¿Borrar ${selected.size} propuesta(s)? Esta acción no se puede deshacer.`)) return;
    for (const id of selected) {
      if (onDelete) await onDelete(id, /* skipConfirm */ true);
    }
    setSelected(new Set());
  }

  const activityCount = ActivityFeed ? ActivityFeed.countLastDay(proposals) : 0;

  return (
    <>
      <div className="dash-hero">
        <div>
          <div className="eyebrow-line">workspace compartido</div>
          <h1 className="greeting">{g1}, <em>{g2}</em></h1>
          <p className="lead">Acá vive cada propuesta que el equipo arma. Cada número es real: pipeline en USD, conversión últimos 90d, actividad por persona.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          {ActivityFeed && (
            <button className="btn btn-ghost" onClick={() => setActivityOpen(true)} title="Ver actividad reciente">
              <Ico.More /> Actividad{activityCount > 0 ? <span className="activity-badge">{activityCount}</span> : null}
            </button>
          )}
          <button className="btn btn-ghost" onClick={() => setRoute({ name: 'settings' })}>
            <Ico.Cog /> Ajustes
          </button>
          <button className="btn btn-primary btn-lg" onClick={() => setRoute({ name: 'new' })}>
            <Ico.Plus /> Nueva propuesta <kbd style={{ marginLeft: 6, background: 'rgba(0,0,0,0.15)', color: 'currentColor', padding: '1px 6px', borderRadius: 3, fontSize: 10 }}>N</kbd>
          </button>
        </div>
      </div>

      {/* ============== STATS reales con drill-down + sparkline ============== */}
      <div className="dash-stats">
        <button className={`stat clickable ${activeStat === 'pipeline' ? 'active' : ''}`} onClick={() => clickStat('pipeline')} title="Click para filtrar la tabla">
          <div className="stat-label">Pipeline activo (USD)</div>
          <div className="stat-value">{FX?.formatUSD(stats.pipelineUSD) || '$0'}</div>
          <Sparkline data={stats.sparkPipeline} color="var(--niuro-cobalt)" />
          <div className="stat-foot">{stats.pipelineCount} {stats.pipelineCount === 1 ? 'propuesta' : 'propuestas'} en juego</div>
        </button>

        <button className={`stat clickable ${activeStat === 'conv' ? 'active' : ''}`} disabled={stats.sent90Count === 0} title="Últimos 90 días">
          <div className="stat-label">Conversion rate</div>
          <div className="stat-value">{stats.conv == null ? '—' : `${Math.round(stats.conv * 100)}%`}</div>
          <Sparkline data={stats.sparkSigned} color="var(--niuro-green, #0E9F6E)" />
          <div className="stat-foot">{stats.sent90Count >= 3 ? 'Últimos 90 días' : 'Muestra insuficiente (<3)'}</div>
        </button>

        <button className={`stat clickable ${activeStat === 'signed' ? 'active' : ''}`} onClick={() => clickStat('signed')} disabled={stats.signedCount === 0}>
          <div className="stat-label">Avg ticket firmado</div>
          <div className="stat-value">{stats.signedCount > 0 ? FX?.formatUSD(stats.avgTicket) : '—'}</div>
          <Sparkline data={stats.sparkSigned} color="var(--niuro-gold)" />
          <div className="stat-foot">{stats.signedCount} {stats.signedCount === 1 ? 'firmada' : 'firmadas'}</div>
        </button>

        <button className={`stat clickable ${activeStat === 'week' ? 'active' : ''}`} onClick={() => clickStat('week')}>
          <div className="stat-label">Esta semana</div>
          <div className="stat-value">{stats.weekCount}</div>
          <Sparkline data={stats.sparkWeek} color="var(--niuro-warm-gray)" />
          <div className="stat-foot">Propuestas tocadas últimos 7d</div>
        </button>
      </div>

      {/* ============== Active stat banner ============== */}
      {activeStat && (
        <div className="drill-banner">
          <span>Filtrando: <strong>{activeStat === 'pipeline' ? 'pipeline activo' : activeStat === 'signed' ? 'firmadas' : 'última semana'}</strong></span>
          <button onClick={() => setActiveStat(null)}>Limpiar</button>
        </div>
      )}

      {/* ============== Saved views pills ============== */}
      <div className="saved-views">
        {(Views?.BUILTIN || []).map((v) => (
          <button key={v.id} className={`view-pill ${view === v.id ? 'active' : ''}`} onClick={() => setView(v.id)}>{v.label}</button>
        ))}
      </div>

      {/* ============== Filtros (mode/status) + buscador ============== */}
      <div className="filters">
        <div className="search">
          <Ico.Search />
          <input placeholder="Buscar por cliente, industria, perfil, autor…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="chip-group">
          <button className={`chip ${modeFilter === 'all' ? 'active' : ''}`} onClick={() => setModeFilter('all')}>Todas</button>
          <button className={`chip ${modeFilter === 'staff-aug' ? 'active' : ''}`} onClick={() => setModeFilter('staff-aug')}>Staff Aug</button>
          <button className={`chip ${modeFilter === 'sprint' ? 'active' : ''}`} onClick={() => setModeFilter('sprint')}>Sprint</button>
        </div>
        <div style={{ width: 1, height: 22, background: 'var(--niuro-light-warm-gray)' }} />
        <div className="chip-group">
          <button className={`chip ${statusFilter === 'all' ? 'active' : ''}`} onClick={() => setStatusFilter('all')}>Todos</button>
          <button className={`chip ${statusFilter === 'draft' ? 'active' : ''}`} onClick={() => setStatusFilter('draft')}>Borrador</button>
          <button className={`chip ${statusFilter === 'sent' ? 'active' : ''}`} onClick={() => setStatusFilter('sent')}>Enviada</button>
          <button className={`chip ${statusFilter === 'signed' ? 'active' : ''}`} onClick={() => setStatusFilter('signed')}>Firmada</button>
          <button className={`chip ${statusFilter === 'archived' ? 'active' : ''}`} onClick={() => setStatusFilter('archived')} title="Ver archivadas">Archivadas</button>
        </div>
      </div>

      {/* ============== Tabla ============== */}
      <div className="prop-table" ref={tableRef}>
        <div className="prop-row header">
          <div>
            <input type="checkbox" checked={allSelected} onChange={toggleSelectAll} title="Seleccionar todas" />
            <button className="col-sort" onClick={() => toggleSort('cliente')} style={{ marginLeft: 8 }}>Cliente / Propuesta {sortIndicator('cliente')}</button>
          </div>
          <div>Modo</div>
          <div>Estado</div>
          <div style={{ textAlign: 'right' }}><button className="col-sort" onClick={() => toggleSort('valor')}>Valor {sortIndicator('valor')}</button></div>
          <div><button className="col-sort" onClick={() => toggleSort('autor')}>Autor</button> · <button className="col-sort" onClick={() => toggleSort('updated')}>Fecha {sortIndicator('updated')}</button></div>
          <div></div>
        </div>

        {loading ? (
          // Loading skeletons
          [0, 1, 2].map((i) => (
            <div key={i} className="prop-row skeleton">
              <div><div className="sk sk-circle" /><div className="sk sk-line" style={{ width: '60%' }} /></div>
              <div><div className="sk sk-pill" /></div>
              <div><div className="sk sk-pill" /></div>
              <div style={{ textAlign: 'right' }}><div className="sk sk-line" style={{ width: 60, marginLeft: 'auto' }} /></div>
              <div><div className="sk sk-line" style={{ width: '80%' }} /></div>
              <div></div>
            </div>
          ))
        ) : filtered.length === 0 ? (
          <div className="empty">
            <div><Ico.FileText /></div>
            {proposals.length === 0 ? (
              <>
                <strong>Aún no hay propuestas en el equipo.</strong>
                <p style={{ margin: '6px 0 14px', fontSize: 13 }}>Pega tu primera transcripción y la IA arma toda la propuesta en 30 segundos.</p>
                <button className="btn btn-primary" onClick={() => setRoute({ name: 'new' })}><Ico.Plus /> Crear primera propuesta</button>
              </>
            ) : (
              <>
                <strong>No hay propuestas con esos filtros.</strong>
                <p style={{ margin: '6px 0 0', fontSize: 13 }}>Cambia los filtros, la vista guardada o la búsqueda arriba.</p>
              </>
            )}
          </div>
        ) : filtered.map((p) => (
          <div key={p.id} className={`prop-row ${selected.has(p.id) ? 'selected' : ''}`} onClick={() => setRoute({ name: 'builder', proposalId: p.id })}>
            <div className="prop-client">
              <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleSelect(p.id)} onClick={(e) => e.stopPropagation()} />
              <div className="prop-logo" style={{ background: (p.client?.logoColor || '#3B5FE5') + '22', color: p.client?.logoColor || '#3B5FE5' }}>{p.client?.initial || (p.client?.name || '?').charAt(0).toUpperCase()}</div>
              <div className="prop-info">
                <div className="prop-name">{p.client?.name || 'Sin cliente'}</div>
                <div className="prop-meta">{p.title || p.role || 'Sin título'}{p.client?.industry ? ` · ${p.client.industry}` : ''}</div>
              </div>
            </div>
            <div><ModePill mode={p.mode} dense /></div>
            <div><StatusBadge status={p.status} /></div>
            <div className="prop-value">
              {FX?.formatUSD(FX.proposalToUSD(p)) || '—'}
              <small>{p.mode === 'sprint' ? 'total · USD' : '× 12 · USD'}</small>
            </div>
            <div className="prop-date">
              <div className="prop-author">{p.owner || 'Anónimo'}</div>
              <small title={p.updatedAt}>{relDate(p.updatedAt || p.createdAt)}</small>
            </div>
            <div style={{ position: 'relative' }}>
              <button className="icon-btn" onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === p.id ? null : p.id); }}><Ico.More /></button>
              {openMenuId === p.id && (
                <div className="prop-menu" onClick={(e) => e.stopPropagation()}>
                  <button className="prop-menu-item" onClick={(e) => { e.stopPropagation(); setOpenMenuId(null); setRoute({ name: 'builder', proposalId: p.id }); }}>Abrir</button>
                  {p.status !== 'archived' && onArchive && (
                    <button className="prop-menu-item" onClick={(e) => { e.stopPropagation(); setOpenMenuId(null); onArchive({ ...p, status: 'archived' }); }}>Archivar</button>
                  )}
                  <button className="prop-menu-item danger" onClick={(e) => { e.stopPropagation(); setOpenMenuId(null); onDelete && onDelete(p.id); }}>Borrar</button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ============== Bulk action bar ============== */}
      {selected.size > 0 && (
        <div className="bulk-bar">
          <strong>{selected.size}</strong> seleccionada{selected.size > 1 ? 's' : ''}
          {onArchive && <button onClick={bulkArchive}>Archivar</button>}
          <button onClick={bulkDelete} className="danger">Borrar</button>
          <button className="ghost" onClick={() => setSelected(new Set())}>Cancelar</button>
        </div>
      )}

      {/* ============== Activity drawer ============== */}
      {ActivityFeed && <ActivityFeed open={activityOpen} onClose={() => setActivityOpen(false)} proposals={proposals} setRoute={setRoute} />}
    </>
  );
}

window.NiuroDashboard = Dashboard;
