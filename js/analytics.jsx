/* global React */
/* Niuro Analytics — Vista de analíticas del workspace
   Ruta: 'analytics'
   Exporta: window.NiuroAnalytics */

const { useState, useMemo } = React;

const CLOSE_PROB = {
  draft: 10, sent: 30, 'in-review': 50,
  negotiation: 70, signed: 100, lost: 0, archived: 0
};

const STATUS_COLORS_CHART = {
  draft: '#D97706', sent: '#2563EB', 'in-review': '#4338CA',
  negotiation: '#7C3AED', signed: '#059669', lost: '#DC2626', archived: '#9CA3AF'
};

const DAY = 86400000;

// Obtener el mes en español (abreviado)
function monthLabel(d) {
  return new Date(d).toLocaleDateString('es', { month: 'short' });
}

// Últimos N meses: array de {label, start, end}
function lastNMonths(n) {
  const result = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = d.getTime();
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    result.push({ label: monthLabel(d), start, end });
  }
  return result;
}

// ============================================================
// Funnel chart (horizontal bars CSS-based)
// ============================================================
function FunnelChart({ stages }) {
  const max = Math.max(...stages.map(s => s.count), 1);
  return (
    <div className="funnel-chart">
      {stages.map(s => (
        <div key={s.key} className="funnel-row">
          <span className="funnel-label">{s.label}</span>
          <div className="funnel-bar-wrap">
            <div
              className="funnel-bar"
              style={{
                width: s.count > 0 ? `${Math.max((s.count / max) * 100, 4)}%` : '4px',
                background: s.color,
                opacity: s.count === 0 ? 0.25 : 1,
              }}
            />
          </div>
          <span className="funnel-count">{s.count}</span>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// Revenue mensual (bar chart SVG)
// ============================================================
function MonthlyBars({ data, height = 80 }) {
  const max = Math.max(...data.map(d => d.value), 1);
  const barW = 28;
  const gap = 10;
  const w = data.length * (barW + gap) - gap;

  return (
    <svg width={w} height={height + 24} style={{ overflow: 'visible' }}>
      {data.map((d, i) => {
        const h = Math.max((d.value / max) * height, d.value > 0 ? 3 : 0);
        const x = i * (barW + gap);
        return (
          <g key={d.label}>
            <rect
              x={x} y={height - h}
              width={barW} height={h}
              rx="3"
              fill="var(--niuro-cobalt)"
              fillOpacity="0.75"
            />
            {d.value > 0 && (
              <title>{d.label}: {d.displayValue}</title>
            )}
            <text
              x={x + barW / 2} y={height + 16}
              textAnchor="middle"
              fontSize="10"
              fill="var(--niuro-warm-gray)"
              fontFamily="var(--font-mono)"
            >{d.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ============================================================
// Distribución de estados (horizontal stacked)
// ============================================================
function StatusDistribution({ proposals, filtered }) {
  const Labels = window.STATUS_LABELS || {};
  const total = filtered.length || 1;
  const counts = {};
  filtered.forEach(p => { counts[p.status] = (counts[p.status] || 0) + 1; });

  const bars = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({ key: k, label: Labels[k] || k, count: v, pct: Math.round((v / total) * 100), color: STATUS_COLORS_CHART[k] || '#9CA3AF' }));

  return (
    <div className="status-dist">
      {bars.map(b => (
        <div key={b.key} className="status-dist-row">
          <span className="status-dist-label">{b.label}</span>
          <div className="status-dist-bar-wrap">
            <div className="status-dist-bar" style={{ width: `${b.pct}%`, background: b.color }} />
          </div>
          <span className="status-dist-pct">{b.pct}%</span>
          <span className="status-dist-count">({b.count})</span>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// Por autor table
// ============================================================
function ByAuthorTable({ proposals, FX, period }) {
  const filtered = useMemo(() => {
    if (period === 'all') return proposals;
    const cutoff = Date.now() - parseInt(period) * DAY;
    return proposals.filter(p => new Date(p.updatedAt || p.createdAt || 0).getTime() > cutoff);
  }, [proposals, period]);

  const authorMap = {};
  filtered.forEach(p => {
    const a = p.owner || 'Anónimo';
    if (!authorMap[a]) authorMap[a] = { name: a, count: 0, totalUSD: 0, signed: 0, lost: 0 };
    authorMap[a].count++;
    authorMap[a].totalUSD += FX?.proposalToUSD(p) || 0;
    if (p.status === 'signed') authorMap[a].signed++;
    if (p.status === 'lost') authorMap[a].lost++;
  });

  const rows = Object.values(authorMap).sort((a, b) => b.totalUSD - a.totalUSD);

  if (rows.length === 0) {
    return <div className="analytics-empty">Sin propuestas en este período.</div>;
  }

  return (
    <table className="author-table">
      <thead>
        <tr>
          <th>Autor</th>
          <th style={{ textAlign: 'right' }}>Propuestas</th>
          <th style={{ textAlign: 'right' }}>Total USD</th>
          <th style={{ textAlign: 'right' }}>Firmadas</th>
          <th style={{ textAlign: 'right' }}>Win %</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(r => {
          const closed = r.signed + r.lost;
          const winRate = closed > 0 ? Math.round((r.signed / closed) * 100) : null;
          return (
            <tr key={r.name}>
              <td>
                <div className="author-name-cell">
                  <div className="author-avatar">{r.name.charAt(0).toUpperCase()}</div>
                  {r.name}
                </div>
              </td>
              <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{r.count}</td>
              <td style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                {FX?.formatUSD(r.totalUSD) || '—'}
              </td>
              <td style={{ textAlign: 'right' }}>{r.signed}</td>
              <td style={{ textAlign: 'right' }}>
                {winRate != null ? (
                  <span className={`win-rate-pill ${winRate >= 50 ? 'good' : winRate >= 25 ? 'mid' : 'low'}`}>{winRate}%</span>
                ) : '—'}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// ============================================================
// ANALYTICS VIEW
// ============================================================
function Analytics({ proposals, setRoute }) {
  const { Ico } = window.NiuroUI;
  const FX = window.NiuroFX;
  const Labels = window.STATUS_LABELS || {};

  const [period, setPeriod] = useState('90'); // días, '0' = todo

  const filtered = useMemo(() => {
    if (period === 'all') return proposals;
    const cutoff = Date.now() - parseInt(period) * DAY;
    return proposals.filter(p => {
      const t = new Date(p.updatedAt || p.createdAt || 0).getTime();
      return t > cutoff;
    });
  }, [proposals, period]);

  const active = useMemo(() => filtered.filter(p => p.status !== 'archived'), [filtered]);

  // Resumen
  const summary = useMemo(() => {
    const total = active.length;
    const pipeline = active.filter(p => ['draft', 'sent', 'in-review', 'negotiation'].includes(p.status)).length;
    const signed = active.filter(p => p.status === 'signed').length;
    const lost = active.filter(p => p.status === 'lost').length;
    const closed = signed + lost;
    const winRate = closed > 0 ? Math.round((signed / closed) * 100) : null;
    const totalUSD = active.reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
    return { total, pipeline, signed, lost, winRate, totalUSD };
  }, [active, FX]);

  // Funnel stages
  const funnelStages = useMemo(() => {
    const stagesOrder = ['draft', 'sent', 'in-review', 'negotiation', 'signed', 'lost'];
    return stagesOrder.map(k => ({
      key: k,
      label: Labels[k] || k,
      count: active.filter(p => p.status === k).length,
      color: STATUS_COLORS_CHART[k] || '#9CA3AF',
    }));
  }, [active, Labels]);

  // Revenue mensual (últimos 6 meses)
  const monthlyData = useMemo(() => {
    const months = lastNMonths(6);
    return months.map(m => {
      const value = proposals
        .filter(p => {
          const t = new Date(p.createdAt || p.updatedAt || 0).getTime();
          return t >= m.start && t < m.end;
        })
        .reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
      return { label: m.label, value, displayValue: FX?.formatUSD(value) || '$0' };
    });
  }, [proposals, FX]);

  const periodOptions = [
    { value: '30', label: '30 días' },
    { value: '90', label: '90 días' },
    { value: '180', label: '6 meses' },
    { value: 'all', label: 'Todo' },
  ];

  return (
    <div className="analytics-view">
      {/* Header */}
      <div className="analytics-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-ghost" onClick={() => setRoute({ name: 'dashboard' })} title="Volver al workspace">
            <Ico.ArrowLeft /> Workspace
          </button>
          <div className="analytics-title-block">
            <div className="eyebrow-line">workspace · métricas</div>
            <h1 className="analytics-title">Analíticas</h1>
          </div>
        </div>
        <div className="period-selector">
          {periodOptions.map(opt => (
            <button
              key={opt.value}
              className={`period-btn ${period === opt.value ? 'active' : ''}`}
              onClick={() => setPeriod(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Resumen en una fila */}
      <div className="analytics-summary-row">
        <div className="analytics-summary-item">
          <div className="analytics-summary-value">{summary.total}</div>
          <div className="analytics-summary-label">Total propuestas</div>
        </div>
        <div className="analytics-summary-sep" />
        <div className="analytics-summary-item">
          <div className="analytics-summary-value">{summary.pipeline}</div>
          <div className="analytics-summary-label">En pipeline</div>
        </div>
        <div className="analytics-summary-sep" />
        <div className="analytics-summary-item">
          <div className="analytics-summary-value" style={{ color: '#059669' }}>{summary.signed}</div>
          <div className="analytics-summary-label">Firmadas</div>
        </div>
        <div className="analytics-summary-sep" />
        <div className="analytics-summary-item">
          <div className="analytics-summary-value" style={{ color: '#DC2626' }}>{summary.lost}</div>
          <div className="analytics-summary-label">Perdidas</div>
        </div>
        <div className="analytics-summary-sep" />
        <div className="analytics-summary-item">
          <div className="analytics-summary-value">
            {summary.winRate != null ? `${summary.winRate}%` : '—'}
          </div>
          <div className="analytics-summary-label">Win rate</div>
        </div>
        <div className="analytics-summary-sep" />
        <div className="analytics-summary-item">
          <div className="analytics-summary-value" style={{ fontSize: 18, fontFamily: 'var(--font-mono)' }}>
            {FX?.formatUSD(summary.totalUSD) || '—'}
          </div>
          <div className="analytics-summary-label">Valor total</div>
        </div>
      </div>

      {/* Grid principal */}
      <div className="analytics-grid">
        {/* Funnel */}
        <div className="analytics-card analytics-card-funnel">
          <div className="analytics-card-header">
            <div className="analytics-card-title">Funnel de pipeline</div>
            <div className="analytics-card-sub">{active.length} propuestas en período</div>
          </div>
          <FunnelChart stages={funnelStages} />
        </div>

        {/* Revenue mensual */}
        <div className="analytics-card analytics-card-monthly">
          <div className="analytics-card-header">
            <div className="analytics-card-title">Valor creado por mes</div>
            <div className="analytics-card-sub">Últimos 6 meses · USD</div>
          </div>
          <div className="monthly-bars-wrap">
            <MonthlyBars data={monthlyData} height={100} />
          </div>
        </div>

        {/* Distribución de estados */}
        <div className="analytics-card analytics-card-dist">
          <div className="analytics-card-header">
            <div className="analytics-card-title">Distribución por estado</div>
            <div className="analytics-card-sub">{active.length} propuestas activas</div>
          </div>
          {active.length > 0 ? (
            <StatusDistribution proposals={proposals} filtered={active} />
          ) : (
            <div className="analytics-empty">Sin propuestas en este período.</div>
          )}
        </div>

        {/* Por autor */}
        <div className="analytics-card analytics-card-authors">
          <div className="analytics-card-header">
            <div className="analytics-card-title">Por autor</div>
            <div className="analytics-card-sub">Rendimiento individual</div>
          </div>
          <ByAuthorTable proposals={proposals} FX={FX} period={period} />
        </div>
      </div>
    </div>
  );
}

window.NiuroAnalytics = Analytics;
