/* global React */
/* Niuro Analytics — Vista de analíticas del workspace
   Ruta: 'analytics'
   Exporta: window.NiuroAnalytics */

const { useState, useMemo } = React;

const CLOSE_PROB = {
  draft: 10,
  sent: 30,
  'in-review': 50,
  negotiation: 70,
  signed: 100,
  lost: 0,
  archived: 0,
};

const STATUS_COLORS_CHART = {
  draft: '#D97706',
  sent: '#2563EB',
  'in-review': '#4338CA',
  negotiation: '#7C3AED',
  signed: '#059669',
  lost: '#DC2626',
  archived: '#9CA3AF',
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

// ─────────────────────────────────────────────────────────────────
// CHART — viewBox fijo 480×150, barras proporcionales. Sin el bug
// de escalar un viewBox de 28px al 100% del ancho del contenedor.
// ─────────────────────────────────────────────────────────────────
function RevenueChart({ data, title }) {
  const [tooltip, setTooltip] = useState(null);

  const VW = 480,
    VH = 150;
  const PAD = { t: 24, b: 30, l: 4, r: 4 };
  const IW = VW - PAD.l - PAD.r;
  const IH = VH - PAD.t - PAD.b;

  const n = data.length || 1;
  const max = Math.max(...data.map((d) => d.value), 1);
  const step = IW / n;
  const barW = Math.min(step * 0.55, 52);

  // Area path para el gradiente bajo la línea
  const pts = data.map((d, i) => ({
    x: PAD.l + i * step + step / 2,
    y: PAD.t + IH - (d.value / max) * IH,
  }));

  const linePath = pts.length > 1 ? `M ${pts.map((p) => `${p.x},${p.y}`).join(' L ')}` : null;

  const areaPath =
    pts.length > 1
      ? `M ${pts[0].x},${pts[0].y} ${pts
          .slice(1)
          .map((p) => `L ${p.x},${p.y}`)
          .join(' ')} L ${pts[pts.length - 1].x},${PAD.t + IH} L ${pts[0].x},${PAD.t + IH} Z`
      : null;

  const gradId = 'rcg';

  return (
    <div className="ac-chart-wrap">
      {tooltip && (
        <div
          className="ac-tooltip"
          style={{ left: `${((tooltip.i * step + step / 2) / VW) * 100}%` }}
        >
          <div className="ac-tooltip-period">{tooltip.label}</div>
          <div className="ac-tooltip-val">{tooltip.display}</div>
        </div>
      )}
      <svg
        viewBox={`0 0 ${VW} ${VH}`}
        width="100%"
        preserveAspectRatio="xMidYMid meet"
        style={{ display: 'block', overflow: 'visible' }}
        onMouseLeave={() => setTooltip(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--niuro-cobalt)" stopOpacity="0.14" />
            <stop offset="90%" stopColor="var(--niuro-cobalt)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Area fill */}
        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}

        {/* Trend line */}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="var(--niuro-cobalt)"
            strokeWidth="1.5"
            strokeOpacity="0.3"
            strokeLinejoin="round"
          />
        )}

        {/* Bars + labels */}
        {data.map((d, i) => {
          const bh = Math.max((d.value / max) * IH, d.value > 0 ? 3 : 0);
          const bx = PAD.l + i * step + step / 2 - barW / 2;
          const by = PAD.t + IH - bh;
          const cx = PAD.l + i * step + step / 2;
          const isHov = tooltip?.i === i;

          return (
            <g
              key={d.label}
              onMouseEnter={() =>
                d.value > 0 && setTooltip({ label: d.label, display: d.displayValue, i })
              }
              style={{ cursor: d.value > 0 ? 'pointer' : 'default' }}
            >
              {/* Hit area */}
              <rect x={bx} y={PAD.t} width={barW} height={IH} fill="transparent" />
              {/* Bar */}
              <rect
                x={bx}
                y={by}
                width={barW}
                height={Math.max(bh, 2)}
                rx="4"
                fill={isHov ? 'var(--niuro-navy)' : 'var(--niuro-cobalt)'}
                fillOpacity={d.value > 0 ? (isHov ? 0.85 : 0.65) : 0.08}
              />
              {/* Value label above bar */}
              {d.value > 0 && (
                <text
                  x={cx}
                  y={by - 5}
                  textAnchor="middle"
                  fontSize="9"
                  fill="var(--niuro-warm-gray)"
                  fontFamily="var(--font-mono)"
                  fontWeight="600"
                >
                  {d.displayValue}
                </text>
              )}
              {/* X axis label */}
              <text
                x={cx}
                y={VH - 4}
                textAnchor="middle"
                fontSize="9"
                fill="var(--niuro-warm-gray)"
                fontFamily="var(--font-mono)"
              >
                {d.label}
              </text>
            </g>
          );
        })}

        {/* Baseline */}
        <line
          x1={PAD.l}
          y1={PAD.t + IH}
          x2={VW - PAD.r}
          y2={PAD.t + IH}
          stroke="var(--niuro-light-warm-gray)"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// FUNNEL — barras con dot de color + badge de conversión
// ─────────────────────────────────────────────────────────────────
function FunnelChart({ stages }) {
  const active = stages.filter((s) => s.count > 0);
  const display =
    active.length > 0
      ? active
      : stages.filter((s) => ['draft', 'sent', 'in-review', 'negotiation'].includes(s.key));

  const max = Math.max(...display.map((s) => s.count), 1);

  if (active.length === 0) {
    return <div className="ac-empty-inline">Sin propuestas en pipeline para este período.</div>;
  }

  return (
    <div className="ac-funnel">
      {display.map((s, i) => {
        const prev = display[i - 1];
        const conv =
          prev && prev.count > 0 && s.key !== 'lost' && i > 0
            ? Math.round((s.count / prev.count) * 100)
            : null;
        const pct = Math.max((s.count / max) * 100, 4);

        return (
          <React.Fragment key={s.key}>
            {conv != null && (
              <div className="ac-funnel-conv">
                <span className="ac-funnel-conv-badge">{conv}% →</span>
              </div>
            )}
            <div className="ac-funnel-row">
              <span className="ac-funnel-dot" style={{ background: s.color }} />
              <span className="ac-funnel-name">{s.label}</span>
              <div className="ac-funnel-track">
                <div className="ac-funnel-fill" style={{ width: `${pct}%`, background: s.color }} />
              </div>
              <span className="ac-funnel-n">{s.count}</span>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// MODE SPLIT — barra dividida + datos por modalidad
// ─────────────────────────────────────────────────────────────────
function ModeSplit({ proposals, FX }) {
  const modes = [
    { key: 'staff-aug', label: 'Staff Aug', color: 'var(--niuro-cobalt)' },
    { key: 'sprint', label: 'Sprint', color: '#D97706' },
  ];

  const stats = useMemo(() => {
    const total = proposals.length || 1;
    return modes.map((m) => {
      const ps = proposals.filter((p) => p.mode === m.key);
      const totalUSD = ps.reduce((a, p) => a + (FX?.proposalToUSD(p) || 0), 0);
      const signed = ps.filter((p) => p.status === 'signed').length;
      const lost = ps.filter((p) => p.status === 'lost').length;
      const closed = signed + lost;
      const winRate = closed > 0 ? Math.round((signed / closed) * 100) : null;
      const pct = total > 0 ? Math.round((ps.length / total) * 100) : 0;
      return { ...m, count: ps.length, totalUSD, winRate, pct };
    });
  }, [proposals, FX]);

  if (proposals.length === 0) {
    return <div className="ac-empty-inline">Sin datos en este período.</div>;
  }

  const hasAny = stats.some((s) => s.count > 0);
  if (!hasAny) {
    return <div className="ac-empty-inline">Sin datos de modalidad.</div>;
  }

  return (
    <div className="ac-mode">
      {/* Barra dividida */}
      <div className="ac-mode-splitbar">
        {stats.map((s) => (
          <div
            key={s.key}
            className="ac-mode-seg"
            style={{ width: `${s.pct}%`, background: s.color }}
          />
        ))}
      </div>

      {/* Filas */}
      {stats.map((s, i) => {
        const wc =
          s.winRate == null ? '' : s.winRate >= 60 ? 'good' : s.winRate >= 30 ? 'mid' : 'low';
        return (
          <div
            key={s.key}
            className={`ac-mode-row${i < stats.length - 1 ? ' ac-mode-row-sep' : ''}`}
          >
            <div className="ac-mode-row-top">
              <div className="ac-mode-row-left">
                <span className="ac-mode-dot" style={{ background: s.color }} />
                <span className="ac-mode-name">{s.label}</span>
              </div>
              <span className="ac-mode-pct">{s.pct}%</span>
            </div>
            <div className="ac-mode-stats">
              <span className="ac-mode-stat">
                <strong>{s.count}</strong> props
              </span>
              <span className="ac-mode-stat mono">
                {s.totalUSD > 0 ? FX?.formatUSD(s.totalUSD) : '—'}
              </span>
              {s.winRate != null ? (
                <span className={`win-rate-pill ${wc}`}>{s.winRate}% win</span>
              ) : (
                <span className="ac-mode-stat">sin cierres</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// AUTHOR TABLE — ranking con barra de valor relativa
// ─────────────────────────────────────────────────────────────────
function AuthorTable({ proposals, FX }) {
  const authorMap = {};
  proposals.forEach((p) => {
    const a = p.owner || 'Anónimo';
    if (!authorMap[a]) authorMap[a] = { name: a, count: 0, totalUSD: 0, signed: 0, lost: 0 };
    authorMap[a].count++;
    authorMap[a].totalUSD += FX?.proposalToUSD(p) || 0;
    if (p.status === 'signed') authorMap[a].signed++;
    if (p.status === 'lost') authorMap[a].lost++;
  });

  const rows = Object.values(authorMap).sort((a, b) => b.totalUSD - a.totalUSD);
  const maxUSD = Math.max(...rows.map((r) => r.totalUSD), 1);

  if (rows.length === 0) {
    return <div className="ac-empty-inline">Sin propuestas en este período.</div>;
  }

  return (
    <table className="ac-author-table">
      <thead>
        <tr>
          <th className="ac-th ac-th-rank">#</th>
          <th className="ac-th">Autor</th>
          <th className="ac-th ac-th-r">Props</th>
          <th className="ac-th ac-th-r">Valor</th>
          <th className="ac-th ac-th-r">Win</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => {
          const closed = r.signed + r.lost;
          const winRate = closed > 0 ? Math.round((r.signed / closed) * 100) : null;
          const wc = winRate == null ? '' : winRate >= 60 ? 'good' : winRate >= 30 ? 'mid' : 'low';
          const barPct = Math.round((r.totalUSD / maxUSD) * 64);
          return (
            <tr key={r.name}>
              <td className="ac-td ac-td-rank">
                <span className="ac-rank-num">{String(i + 1).padStart(2, '0')}</span>
              </td>
              <td className="ac-td">
                <div className="ac-author-cell">
                  <div className="ac-author-avatar">{r.name.charAt(0).toUpperCase()}</div>
                  <span className="ac-author-name">{r.name}</span>
                </div>
              </td>
              <td className="ac-td ac-td-r ac-mono">{r.count}</td>
              <td className="ac-td ac-td-r">
                <div className="ac-value-cell">
                  <div className="ac-value-bar" style={{ width: barPct + 'px' }} />
                  <span className="ac-mono">{FX?.formatUSD(r.totalUSD) || '—'}</span>
                </div>
              </td>
              <td className="ac-td ac-td-r">
                {winRate != null ? (
                  <span className={`win-rate-pill ${wc}`}>{winRate}%</span>
                ) : (
                  <span className="ac-na">—</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

// ─────────────────────────────────────────────────────────────────
// ANALYTICS — vista principal
// ─────────────────────────────────────────────────────────────────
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
    return proposals.filter((p) => {
      const t = new Date(p.updatedAt || p.createdAt || 0).getTime();
      return t > cutoff;
    });
  }, [proposals, period]);

  const active = useMemo(() => filtered.filter((p) => p.status !== 'archived'), [filtered]);

  // Summary metrics
  const summary = useMemo(() => {
    const pipeline = active.filter((p) =>
      ['draft', 'sent', 'in-review', 'negotiation'].includes(p.status)
    );
    const signed = active.filter((p) => p.status === 'signed').length;
    const lost = active.filter((p) => p.status === 'lost').length;
    const closed = signed + lost;
    const winRate = closed > 0 ? Math.round((signed / closed) * 100) : null;
    const totalUSD = active.reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
    const forecast = pipeline.reduce((acc, p) => {
      return acc + ((FX?.proposalToUSD(p) || 0) * (CLOSE_PROB[p.status] || 10)) / 100;
    }, 0);
    const avgDeal =
      signed > 0
        ? active
            .filter((p) => p.status === 'signed')
            .reduce((a, p) => a + (FX?.proposalToUSD(p) || 0), 0) / signed
        : null;
    return {
      total: active.length,
      pipelineCount: pipeline.length,
      signed,
      lost,
      winRate,
      totalUSD,
      forecast,
      avgDeal,
    };
  }, [active, FX]);

  // Funnel stages
  const funnelStages = useMemo(() => {
    return ['draft', 'sent', 'in-review', 'negotiation', 'signed', 'lost'].map((k) => ({
      key: k,
      label: Labels[k] || k,
      count: active.filter((p) => p.status === k).length,
      color: STATUS_COLORS_CHART[k] || '#9CA3AF',
    }));
  }, [active, Labels]);

  // Chart data respetando el período
  const { chartData, chartTitle } = useMemo(() => {
    let buckets, title;
    if (period === '30') {
      const weeks = lastNWeeks(4);
      buckets = weeks.map((w) => {
        const value = proposals
          .filter((p) => {
            const t = new Date(p.createdAt || p.updatedAt || 0).getTime();
            return t >= w.start && t < w.end;
          })
          .reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
        return { label: w.label, value, displayValue: FX?.formatUSD(value) || '$0' };
      });
      title = 'Últimas 4 semanas · USD';
    } else {
      const n = period === '90' ? 3 : period === '180' ? 6 : 12;
      const months = lastNMonths(n);
      buckets = months.map((m) => {
        const value = proposals
          .filter((p) => {
            const t = new Date(p.createdAt || p.updatedAt || 0).getTime();
            return t >= m.start && t < m.end;
          })
          .reduce((acc, p) => acc + (FX?.proposalToUSD(p) || 0), 0);
        return { label: m.label, value, displayValue: FX?.formatUSD(value) || '$0' };
      });
      title = n === 3 ? 'Últimos 3 meses' : n === 6 ? 'Últimos 6 meses' : 'Últimos 12 meses';
    }
    return { chartData: buckets, chartTitle: title };
  }, [proposals, FX, period]);

  const winRateClass =
    summary.winRate == null
      ? ''
      : summary.winRate >= 50
        ? 'pos'
        : summary.winRate >= 25
          ? 'warn'
          : 'neg';

  // Empty state total
  if (proposals.length === 0) {
    return (
      <div className="analytics-view">
        <div className="ac-header">
          <div className="ac-header-left">
            <button className="btn btn-ghost" onClick={() => setRoute({ name: 'dashboard' })}>
              <Ico.ArrowLeft /> Workspace
            </button>
            <div>
              <div className="eyebrow-line">workspace · métricas</div>
              <h1 className="analytics-title">Analíticas</h1>
            </div>
          </div>
        </div>
        <div className="ac-fullpage-empty">
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
            <rect x="6" y="28" width="8" height="14" rx="2" fill="currentColor" opacity="0.15" />
            <rect x="20" y="18" width="8" height="24" rx="2" fill="currentColor" opacity="0.25" />
            <rect x="34" y="10" width="8" height="32" rx="2" fill="currentColor" opacity="0.12" />
          </svg>
          <h3>Sin propuestas todavía</h3>
          <p>Creá tu primera propuesta para empezar a ver métricas del pipeline.</p>
          <button className="btn btn-primary" onClick={() => setRoute({ name: 'builder' })}>
            Crear propuesta
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-view">
      {/* ── Header ── */}
      <div className="ac-header">
        <div className="ac-header-left">
          <button className="btn btn-ghost" onClick={() => setRoute({ name: 'dashboard' })}>
            <Ico.ArrowLeft /> Workspace
          </button>
          <div>
            <div className="eyebrow-line">workspace · métricas</div>
            <h1 className="analytics-title">Analíticas</h1>
          </div>
        </div>
        <div className="period-selector">
          {periodOptions.map((opt) => (
            <button
              key={opt.value}
              className={`period-btn${period === opt.value ? ' active' : ''}`}
              onClick={() => setPeriod(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── KPI strip ── */}
      <div className="ac-kpi-strip">
        <div className="ac-kpi">
          <div className="ac-kpi-label">Total</div>
          <div className="ac-kpi-value">{summary.total}</div>
          <div className="ac-kpi-sub">propuestas</div>
        </div>
        <div className="ac-kpi-sep" />
        <div className="ac-kpi">
          <div className="ac-kpi-label">Pipeline</div>
          <div className="ac-kpi-value ac-kpi-mono">{FX?.formatUSD(summary.totalUSD) || '—'}</div>
          <div className="ac-kpi-sub">{summary.pipelineCount} activas</div>
        </div>
        <div className="ac-kpi-sep" />
        <div className="ac-kpi">
          <div className="ac-kpi-label">Forecast</div>
          <div className="ac-kpi-value ac-kpi-mono">{FX?.formatUSD(summary.forecast) || '—'}</div>
          <div className="ac-kpi-sub">ponderado</div>
        </div>
        <div className="ac-kpi-sep" />
        <div className="ac-kpi">
          <div className="ac-kpi-label">Win rate</div>
          <div className={`ac-kpi-value ac-kpi-${winRateClass || 'neutral'}`}>
            {summary.winRate != null ? `${summary.winRate}%` : '—'}
          </div>
          <div className="ac-kpi-sub">{summary.signed} firmadas</div>
        </div>
        <div className="ac-kpi-sep" />
        <div className="ac-kpi">
          <div className="ac-kpi-label">Deal promedio</div>
          <div className="ac-kpi-value ac-kpi-mono">
            {summary.avgDeal ? FX?.formatUSD(summary.avgDeal) : '—'}
          </div>
          <div className="ac-kpi-sub">firmadas</div>
        </div>
      </div>
      <div className="ac-period-label">
        Período: {periodOptions.find((o) => o.value === period)?.label}
      </div>

      {/* ── Grid principal: chart + funnel ── */}
      <div className="ac-grid-main">
        {/* Gráfico de volumen */}
        <div className="ac-card">
          <div className="ac-card-head">
            <div className="ac-card-title">Volumen mensual</div>
            <div className="ac-card-sub">{chartTitle} · USD</div>
          </div>
          <RevenueChart data={chartData} />
        </div>

        {/* Funnel */}
        <div className="ac-card">
          <div className="ac-card-head">
            <div className="ac-card-title">Embudo</div>
            <div className="ac-card-sub">Pipeline activo · período</div>
          </div>
          <FunnelChart stages={funnelStages} />
        </div>
      </div>

      {/* ── Grid inferior: modalidad + autores ── */}
      <div className="ac-grid-bottom">
        {/* Staff Aug vs Sprint */}
        <div className="ac-card">
          <div className="ac-card-head">
            <div className="ac-card-title">Modalidad</div>
            <div className="ac-card-sub">Staff Aug vs Sprint</div>
          </div>
          <ModeSplit proposals={active} FX={FX} />
        </div>

        {/* Por autor */}
        <div className="ac-card ac-card-overflow">
          <div className="ac-card-head">
            <div className="ac-card-title">Por autor</div>
            <div className="ac-card-sub">Rendimiento en el período</div>
          </div>
          <AuthorTable proposals={active} FX={FX} />
        </div>
      </div>
    </div>
  );
}

window.NiuroAnalytics = Analytics;
