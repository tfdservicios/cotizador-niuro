/* global React */
/* Niuro Analytics — Vista de analíticas del workspace
   Ruta: 'analytics'
   Exporta: window.NiuroAnalytics */

const { useState, useMemo, useRef } = React;

const CLOSE_PROB = {
  draft: 10, sent: 30, 'in-review': 50,
  negotiation: 70, signed: 100, lost: 0, archived: 0
};

const STATUS_COLORS_CHART = {
  draft: '#D97706', sent: '#2563EB', 'in-review': '#4338CA',
  negotiation: '#7C3AED', signed: '#059669', lost: '#DC2626', archived: '#9CA3AF'
};

const DAY = 86400000;
const WEEK = 7 * DAY;

function monthLabel(d) {
  return new Date(d).toLocaleDateString('es', { month: 'short' });
}

function weekLabel(d) {
  const dt = new Date(d);
  return `${dt.getDate()} ${dt.toLocaleDateString('es', { month: 'short' })}`;
}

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

function lastNWeeks(n) {
  const result = [];
  const now = Date.now();
  for (let i = n - 1; i >= 0; i--) {
    const start = now - (i + 1) * WEEK;
    const end = now - i * WEEK;
    result.push({ label: weekLabel(start), start, end });
  }
  return result;
}

// ============================================================
// Funnel con conversión entre etapas
// ============================================================
function FunnelWithConversion({ stages }) {
  // Mostrar solo etapas con count > 0; si todas son 0, mostrar las 4 del pipeline activo
  const withData = stages.filter(s => s.count > 0);
  const displayStages = withData.length > 0
    ? withData
    : stages.filter(s => ['draft', 'sent', 'in-review', 'negotiation'].includes(s.key));

  const max = Math.max(...displayStages.map(s => s.count), 1);

  if (withData.length === 0) {
    return <div className="analytics-empty">Sin propuestas en el pipeline para este período.</div>;
  }

  return (
    <div className="funnel-chart">
      {displayStages.map((s, i) => {
        const prev = displayStages[i - 1];
        // Solo mostrar conversión entre etapas de avance (no hacia lost)
        const convRate = prev && prev.count > 0 && s.key !== 'lost' && i > 0
          ? Math.round((s.count / prev.count) * 100)
          : null;

        return (
          <React.Fragment key={s.key}>
            {convRate != null && (
              <div className="funnel-conv">
                <span className="funnel-conv-arrow">↓</span>
                <span className="funnel-conv-rate">{convRate}% avanzaron</span>
              </div>
            )}
            <div className="funnel-row">
              <span className="funnel-label">{s.label}</span>
              <div className="funnel-bar-wrap">
                <div
                  className="funnel-bar"
                  style={{
                    width: `${Math.max((s.count / max) * 100, 4)}%`,
                    background: s.color,
                  }}
                />
              </div>
              <span className="funnel-count">{s.count}</span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ============================================================
// Bar chart responsivo con tooltip hover
// ============================================================
function MonthlyBars({ data, height = 100 }) {
  const [tooltip, setTooltip] = useState(null);
  const max = Math.max(...data.map(d => d.value), 1);

  const barW = 28;
  const gap = 10;
  const totalW = Math.max(data.length * (barW + gap) - gap, 1);
  const svgH = height + 28;

  return (
    <div className="monthly-bars-wrap" style={{ position: 'relative' }}>
      <svg
        viewBox={`0 0 ${totalW} ${svgH}`}
        width="100%"
        preserveAspectRatio="xMidYMid meet"
        style={{ overflow: 'visible', display: 'block' }}
        onMouseLeave={() => setTooltip(null)}
      >
        {data.map((d, i) => {
          const h = Math.max((d.value / max) * height, d.value > 0 ? 4 : 0);
          const x = i * (barW + gap);
          const isHovered = tooltip?.i === i;
          return (
            <g
              key={d.label}
              onMouseEnter={() => d.value > 0 && setTooltip({ label: d.label, display: d.displayValue, i })}
              style={{ cursor: d.value > 0 ? 'pointer' : 'default' }}
            >
              {/* Invisible hit area */}
              <rect x={x} y={0} width={barW} height={height} fill="transparent" />
              {/* Bar */}
              <rect
                x={x} y={height - h}
                width={barW} height={Math.max(h, 2)}
                rx="3"
                fill={isHovered ? 'var(--niuro-navy)' : 'var(--niuro-cobalt)'}
                fillOpacity={d.value > 0 ? (isHovered ? 0.9 : 0.72) : 0.1}
              />
              <text
                x={x + barW / 2} y={height + 18}
                textAnchor="middle"
                fontSize="9"
                fill="var(--niuro-warm-gray)"
                fontFamily="var(--font-mono)"
              >{d.label}</text>
            </g>
          );
        })}
      </svg>
      {tooltip && (
        <div
          className="chart-tooltip"
          style={{ left: `${((tooltip.i * (barW + gap) + barW / 2) / totalW) * 100}%` }}
        >
          <div className="chart-tooltip-label">{tooltip.label}</div>
          <div className="chart-tooltip-value">{tooltip.display}</div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// Card: Staff Aug vs Sprint
// ============================================================
function ByModeCard({ proposals, FX }) {
  const modes = [
    { key: 'staff-aug', label: 'Staff Aug', color: 'var(--niuro-cobalt)' },
    { key: 'sprint', label: 'Sprint', color: '#D97706' },
  ];

  const stats = useMemo(() => {
    const total = proposals.length || 1;
    return modes.map(m => {
      const ps = proposals.filter(p => p.mode === m.key);
      const totalUSD = ps.reduce((a, p) => a + (FX?.proposalToUSD(p) || 0), 0);
      const signed = ps.filter(p => p.status === 'signed').length;
      const lost = ps.filter(p => p.status === 'lost').length;
      const closed = signed + lost;
      const winRate = closed > 0 ? Math.round((signed / closed) * 100) : null;
      const pct = Math.round((ps.length / total) * 100);
      return { ...m, count: ps.length, totalUSD, winRate, pct };
    });
  }, [proposals, FX]);

  if (proposals.length === 0) {
    return <div className="analytics-empty">Sin propuestas en este período.</div>;
  }

  return (
    <div className="mode-card">
      {stats.map(s => (
        <div key={s.key} className="mode-card-row">
          <div className="mode-card-meta">
            <span className="mode-card-dot" style={{ background: s.color }} />
            <span className="mode-card-label">{s.label}</span>
            <span className="mode-card-pct">{s.pct}%</span>
          </div>
          <div className="mode-card-bar-wrap">
            <div
              className="mode-card-bar"
              style={{ width: `${s.pct}%`, background: s.color }}
            />
          </div>
          <div className="mode-card-numbers">
            <span className="mode-card-count">{s.count} prop.</span>
            <span className="mode-card-value" style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
              {s.totalUSD > 0 ? FX?.formatUSD(s.totalUSD) : '—'}
            </span>
            {s.winRate != null ? (
              <span className={`win-rate-pill ${s.winRate >= 50 ? 'good' : s.winRate >= 25 ? 'mid' : 'low'}`}>
                {s.winRate}% win
              </span>
            ) : <span className="mode-card-no-data">—</span>}
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// Distribución de estados
// ============================================================
function StatusDistribution({ filtered }) {
  const Labels = window.STATUS_LABELS || {};
  const total = filtered.length || 1;
  const counts = {};
  filtered.forEach(p => { counts[p.status] = (counts[p.status] || 0) + 1; });

  const bars = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({
      key: k, label: Labels[k] || k, count: v,
      pct: Math.round((v / total) * 100),
      color: STATUS_COLORS_CHART[k] || '#9CA3AF',
    }));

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
// Por autor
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

  const [period, setPeriod] = useState('90');

  const periodOptions = [
    { value: '30', label: '30 días' },
    { value: '90', label: '90 días' },
    { value: '180', label: '6 meses' },
    { value: 'all', label: 'Todo' },
  ];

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
    const pipeline = active.filter(p => ['draft', 'sent', 'in-review', 'negotiation'].includes(p.status));
    const pipelineCount = pipeline.length;
    const signed = active.filter(p => p.status === 'signed').length;
    const lost = active.filter(p => p.status === 'lost').length;
    const closed = signed + lost;
    const winRate = closed > 0 ? Math.round((signed / closed) * 100) : null;
    const totalUSD = active.reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
    const forecast = pipeline.reduce((acc, p) => {
      return acc + (FX?.proposalToUSD(p) || 0) * (CLOSE_PROB[p.status] || 10) / 100;
    }, 0);
    return { total, pipelineCount, signed, lost, winRate, totalUSD, forecast };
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

  // Revenue por período (semanal o mensual según período activo)
  const { buckets, chartTitle } = useMemo(() => {
    let buckets, chartTitle;
    if (period === '30') {
      const weeks = lastNWeeks(4);
      buckets = weeks.map(w => {
        const value = proposals
          .filter(p => { const t = new Date(p.createdAt || p.updatedAt || 0).getTime(); return t >= w.start && t < w.end; })
          .reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
        return { label: w.label, value, displayValue: FX?.formatUSD(value) || '$0' };
      });
      chartTitle = 'Últimas 4 semanas · USD';
    } else {
      const n = period === '90' ? 3 : period === '180' ? 6 : 12;
      const months = lastNMonths(n);
      buckets = months.map(m => {
        const value = proposals
          .filter(p => { const t = new Date(p.createdAt || p.updatedAt || 0).getTime(); return t >= m.start && t < m.end; })
          .reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
        return { label: m.label, value, displayValue: FX?.formatUSD(value) || '$0' };
      });
      chartTitle = n === 3 ? 'Últimos 3 meses · USD' : n === 6 ? 'Últimos 6 meses · USD' : 'Últimos 12 meses · USD';
    }
    return { buckets, chartTitle };
  }, [proposals, FX, period]);

  // ¿Hay variedad de estados para mostrar distribución?
  const statusVariety = funnelStages.filter(s => s.count > 0).length > 1;
  const periodLabel = periodOptions.find(o => o.value === period)?.label || '';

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

      {/* Summary row + período */}
      <div className="analytics-summary-wrap">
        <div className="analytics-summary-row">
          <div className="analytics-summary-item">
            <div className="analytics-summary-value">{summary.total}</div>
            <div className="analytics-summary-label">Total</div>
          </div>
          <div className="analytics-summary-sep" />
          <div className="analytics-summary-item">
            <div className="analytics-summary-value">{summary.pipelineCount}</div>
            <div className="analytics-summary-label">En pipeline</div>
          </div>
          <div className="analytics-summary-sep" />
          <div className="analytics-summary-item">
            <div className="analytics-summary-value" style={{ fontSize: 17, fontFamily: 'var(--font-mono)' }}>
              {summary.forecast > 0 ? FX?.formatUSD(summary.forecast) : '—'}
            </div>
            <div className="analytics-summary-label">Forecast</div>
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
            <div className="analytics-summary-value" style={{ fontSize: 17, fontFamily: 'var(--font-mono)' }}>
              {FX?.formatUSD(summary.totalUSD) || '—'}
            </div>
            <div className="analytics-summary-label">Valor total</div>
          </div>
        </div>
        <div className="analytics-summary-period-label">Período: {periodLabel}</div>
      </div>

      {/* Empty state */}
      {active.length === 0 ? (
        <div className="analytics-empty-state">
          <svg width="52" height="44" viewBox="0 0 52 44" fill="none" style={{ color: 'var(--niuro-warm-gray)' }}>
            <rect x="2" y="30" width="10" height="12" rx="2" fill="currentColor" opacity="0.2"/>
            <rect x="15" y="20" width="10" height="22" rx="2" fill="currentColor" opacity="0.2"/>
            <rect x="28" y="8" width="10" height="34" rx="2" fill="currentColor" opacity="0.2"/>
            <rect x="41" y="24" width="9" height="18" rx="2" fill="currentColor" opacity="0.2"/>
          </svg>
          <p>Sin propuestas en este período</p>
          {period !== 'all' && (
            <button className="btn btn-ghost" onClick={() => setPeriod('all')}>Ver todas las propuestas</button>
          )}
        </div>
      ) : (
        <div className="analytics-grid">
          {/* Funnel + conversión */}
          <div className="analytics-card analytics-card-funnel">
            <div className="analytics-card-header">
              <div className="analytics-card-title">Funnel de pipeline</div>
              <div className="analytics-card-sub">{active.length} propuesta{active.length !== 1 ? 's' : ''} en período</div>
            </div>
            <FunnelWithConversion stages={funnelStages} />
          </div>

          {/* Revenue por período (responsivo) */}
          <div className="analytics-card analytics-card-monthly">
            <div className="analytics-card-header">
              <div className="analytics-card-title">Valor creado</div>
              <div className="analytics-card-sub">{chartTitle}</div>
            </div>
            <MonthlyBars data={buckets} height={100} />
          </div>

          {/* Staff Aug vs Sprint */}
          <div className="analytics-card analytics-card-mode">
            <div className="analytics-card-header">
              <div className="analytics-card-title">Staff Aug vs Sprint</div>
              <div className="analytics-card-sub">Distribución del pipeline</div>
            </div>
            <ByModeCard proposals={active} FX={FX} />
          </div>

          {/* Distribución por estado — solo si hay > 1 estado distinto */}
          {statusVariety && (
            <div className="analytics-card analytics-card-dist">
              <div className="analytics-card-header">
                <div className="analytics-card-title">Por estado</div>
                <div className="analytics-card-sub">{active.length} propuestas activas</div>
              </div>
              <StatusDistribution filtered={active} />
            </div>
          )}

          {/* Por autor (full width) */}
          <div className={`analytics-card analytics-card-authors${!statusVariety ? ' analytics-card-authors-wide' : ''}`}>
            <div className="analytics-card-header">
              <div className="analytics-card-title">Por autor</div>
              <div className="analytics-card-sub">Rendimiento individual</div>
            </div>
            <ByAuthorTable proposals={proposals} FX={FX} period={period} />
          </div>
        </div>
      )}
    </div>
  );
}

window.NiuroAnalytics = Analytics;
