/* global React */
const { useState, useMemo } = React;

function getUserName() {
  try { return localStorage.getItem('niuro_user_name') || ''; } catch { return ''; }
}

function Dashboard({ proposals, setRoute, initialFilter, loading, onDelete }) {
  const { Ico, StatusBadge, ModePill } = window.NiuroUI;
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState(initialFilter || 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [openMenuId, setOpenMenuId] = useState(null);
  const userName = getUserName();

  const filtered = useMemo(() => {
    return proposals.filter(p => {
      if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (query) {
        const q = query.toLowerCase();
        const haystack = [p.client?.name, p.client?.industry, p.title, p.owner].join(' ').toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [proposals, query, modeFilter, statusFilter]);

  // Stats
  const stats = useMemo(() => {
    const open = proposals.filter(p => p.status === 'sent' || p.status === 'draft').length;
    const signedThisMonth = proposals.filter(p => p.status === 'signed').length;
    const valueSigned = proposals.filter(p => p.status === 'signed').reduce((acc, p) => {
      if (p.pricing?.total) return acc + (p.pricing.currency === 'USD' ? p.pricing.total : 0);
      if (p.pricing?.monthlyMin && p.pricing.currency === 'USD') return acc + p.pricing.monthlyMin * 12;
      return acc;
    }, 0);
    return {
      total: proposals.length,
      open,
      signed: signedThisMonth,
      valueSigned,
    };
  }, [proposals]);

  function greeting() {
    const name = userName ? userName.split(' ')[0] : 'equipo';
    if (stats.total === 0) return `Hola ${name}, este es el dashboard compartido del equipo.`;
    if (stats.open === 0) return `Hola ${name}, no hay propuestas en curso ahora mismo.`;
    if (stats.open === 1) return `Hola ${name}, hay una propuesta en curso.`;
    return `Hola ${name}, hay ${stats.open} propuestas en curso.`;
  }

  return (
    <>
      <div className="dash-hero">
        <div>
          <div className="eyebrow-line">workspace compartido</div>
          <h1 className="greeting">{greeting().split(',')[0]}, <em>{greeting().split(',')[1]?.trim() || ''}</em></h1>
          <p className="lead">Acá vive cada propuesta que el equipo arma. Filtra por modo o cliente, abre cualquiera para reusar estructura, o arranca una nueva.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={() => setRoute({ name: 'settings' })}>
            <Ico.Cog /> Configurar
          </button>
          <button className="btn btn-primary btn-lg" onClick={() => setRoute({ name: 'new' })}>
            <Ico.Plus /> Nueva propuesta
          </button>
        </div>
      </div>

      <div className="dash-stats">
        <div className="stat">
          <div className="stat-label">Total propuestas</div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-foot">Histórico completo del equipo</div>
        </div>
        <div className="stat">
          <div className="stat-label">En curso</div>
          <div className="stat-value">{stats.open}</div>
          <div className="stat-foot">Borradores + enviadas</div>
        </div>
        <div className="stat">
          <div className="stat-label">Firmadas</div>
          <div className="stat-value">{stats.signed}</div>
          <div className="stat-foot">Acumulado</div>
        </div>
        <div className="stat">
          <div className="stat-label">Valor firmado (USD)</div>
          <div className="stat-value">${(stats.valueSigned / 1000).toFixed(1)}K</div>
          <div className="stat-foot">Sprints + 12m anualizado</div>
        </div>
      </div>

      <div className="filters">
        <div className="search">
          <Ico.Search />
          <input
            placeholder="Buscar por cliente, industria, perfil, autor…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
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
        </div>
      </div>

      <div className="prop-table">
        <div className="prop-row header">
          <div>Cliente / Propuesta</div>
          <div>Modo</div>
          <div>Estado</div>
          <div style={{ textAlign: 'right' }}>Valor</div>
          <div>Autor · Fecha</div>
          <div></div>
        </div>
        {loading ? (
          <div className="empty">
            <div className="loading-spinner"></div>
            <strong>Cargando propuestas del equipo…</strong>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty">
            <div><Ico.FileText /></div>
            <strong>{proposals.length === 0 ? 'Aún no hay propuestas en el equipo.' : 'No hay propuestas con esos filtros.'}</strong>
            <p style={{ margin: '6px 0 0', fontSize: 13 }}>
              {proposals.length === 0
                ? 'Arranca la primera con el botón "Nueva propuesta" arriba a la derecha.'
                : 'Ajusta los filtros o arranca una nueva propuesta.'}
            </p>
          </div>
        ) : filtered.map(p => (
          <div key={p.id} className="prop-row" onClick={() => setRoute({ name: 'builder', proposalId: p.id })}>
            <div className="prop-client">
              <div className="prop-logo" style={{ background: (p.client?.logoColor || '#3B5FE5') + '22', color: p.client?.logoColor || '#3B5FE5' }}>{p.client?.initial || (p.client?.name || '?').charAt(0).toUpperCase()}</div>
              <div className="prop-info">
                <div className="prop-name">{p.client?.name || 'Sin cliente'}</div>
                <div className="prop-meta">{p.title || p.role || 'Sin título'}{p.client?.industry ? ` · ${p.client.industry}` : ''}</div>
              </div>
            </div>
            <div><ModePill mode={p.mode} dense /></div>
            <div><StatusBadge status={p.status} /></div>
            <div className="prop-value">
              {p.displayValue || (p.pricing?.total ? `$${(p.pricing.total / 1000).toFixed(0)}K` : p.pricing?.monthlyMin ? `$${(p.pricing.monthlyMin / 1000).toFixed(0)}K` : '—')}
              <small>{p.mode === 'sprint' ? 'total · precio cerrado' : 'mensual'}</small>
            </div>
            <div className="prop-date">
              <div className="prop-author">{p.owner || 'Anónimo'}</div>
              <small>{(p.updatedAt || p.createdAt || '').slice(0, 10)}</small>
            </div>
            <div style={{ position: 'relative' }}>
              <button className="icon-btn" onClick={(e) => { e.stopPropagation(); setOpenMenuId(openMenuId === p.id ? null : p.id); }}><Ico.More /></button>
              {openMenuId === p.id && (
                <div className="prop-menu" onClick={(e) => e.stopPropagation()}>
                  <button className="prop-menu-item" onClick={(e) => { e.stopPropagation(); setOpenMenuId(null); setRoute({ name: 'builder', proposalId: p.id }); }}>Abrir</button>
                  <button className="prop-menu-item danger" onClick={(e) => { e.stopPropagation(); setOpenMenuId(null); onDelete && onDelete(p.id); }}>Borrar</button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

window.NiuroDashboard = Dashboard;
