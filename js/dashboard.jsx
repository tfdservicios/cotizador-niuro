/* global React */
const { useState, useMemo } = React;

function Dashboard({ proposals, setRoute, initialFilter }) {
  const { Ico, StatusBadge, ModePill } = window.NiuroUI;
  const [query, setQuery] = useState('');
  const [modeFilter, setModeFilter] = useState(initialFilter || 'all');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    return proposals.filter(p => {
      if (modeFilter !== 'all' && p.mode !== modeFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (query) {
        const q = query.toLowerCase();
        const haystack = [p.client.name, p.client.industry, p.title, p.owner].join(' ').toLowerCase();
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
      if (p.pricing.total) return acc + (p.pricing.currency === 'USD' ? p.pricing.total : 0);
      if (p.pricing.monthlyMin && p.pricing.currency === 'USD') return acc + p.pricing.monthlyMin * 12;
      return acc;
    }, 0);
    return {
      total: proposals.length,
      open,
      signed: signedThisMonth,
      valueSigned,
    };
  }, [proposals]);

  return (
    <>
      <div className="dash-hero">
        <div>
          <div className="eyebrow-line">workspace</div>
          <h1 className="greeting">Oye Tomás, <em>tenemos seis propuestas en curso.</em></h1>
          <p className="lead">Acá vive cada propuesta que has armado. Filtra por modo o cliente, abre cualquiera para reusar estructura, o arranca una nueva.</p>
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
          <div className="stat-foot">Histórico completo</div>
        </div>
        <div className="stat">
          <div className="stat-label">En curso</div>
          <div className="stat-value">{stats.open}</div>
          <div className="stat-foot"><span className="up">+2</span> esta semana</div>
        </div>
        <div className="stat">
          <div className="stat-label">Firmadas</div>
          <div className="stat-value">{stats.signed}</div>
          <div className="stat-foot">Acumulado del trimestre</div>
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
            placeholder="Buscar por cliente, industria, perfil…"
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
          <div>Actualizada</div>
          <div></div>
        </div>
        {filtered.length === 0 ? (
          <div className="empty">
            <div><Ico.FileText /></div>
            <strong>No hay propuestas con esos filtros.</strong>
            <p style={{ margin: '6px 0 0', fontSize: 13 }}>Ajusta los filtros o arranca una nueva propuesta desde el botón de arriba.</p>
          </div>
        ) : filtered.map(p => (
          <div key={p.id} className="prop-row" onClick={() => setRoute({ name: 'builder', proposalId: p.id })}>
            <div className="prop-client">
              <div className="prop-logo" style={{ background: p.client.logoColor + '22', color: p.client.logoColor }}>{p.client.initial}</div>
              <div className="prop-info">
                <div className="prop-name">{p.client.name}</div>
                <div className="prop-meta">{p.title} · {p.client.industry}</div>
              </div>
            </div>
            <div><ModePill mode={p.mode} dense /></div>
            <div><StatusBadge status={p.status} /></div>
            <div className="prop-value">
              {p.displayValue}
              <small>{p.mode === 'sprint' ? 'total · precio cerrado' : 'mensual'}</small>
            </div>
            <div className="prop-date">{p.updatedAt}</div>
            <div>
              <button className="icon-btn" onClick={(e) => { e.stopPropagation(); }}><Ico.More /></button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

window.NiuroDashboard = Dashboard;
