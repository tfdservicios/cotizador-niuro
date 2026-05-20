/* global React */
const { useState, useEffect, useMemo } = React;

// ============================================================
// Defaults para settings (si KV no tiene nada guardado todavía)
// ============================================================
const DEFAULT_VOICE = {
  voiceLine:
    "Tomás Ffrench-Davis, MD Niuro México. Founder chileno en CDMX, 15 años emprendiendo. Habla founder a founder, no consultora. Primera persona plural ('nosotros', 'proponemos'). Cercano, cálido, con onda. Vulnerable cuando cabe.",
  banned:
    'potenciar, robusto, transformador, seamless, sinergias, crucial, fundamental, panorama, llevar al siguiente nivel, adicionalmente, leverage, empower, en resumen, profundamente, sin lugar a dudas, soluciones innovadoras, outsourcing, reclutamiento, reclutador',
  rules:
    '• Nada de guion largo (—). Usa puntos, comas, dos puntos, paréntesis.\n• Tuteo siempre. Nombre de pila.\n• Cards máximo 32 palabras y 2 frases.\n• Si falta un dato, escribe \'Pendiente por confirmar\', nunca inventes.\n• Staff Aug: NO mencionar "30/60/90 días" como marco de valor. Usar tramos sin números (Arranque / Primeras entregas / Integración plena / Autonomía).\n• Staff Aug: mencionar siempre el filtro de Niuro (menos del 4% pasan el proceso).\n• Staff Aug: la cláusula de absorción es 17% pago único, sin cuotas. Solo se incluye si el cliente la pidió.',
};

const DEFAULT_ENTITIES = {
  chile: { name: '', rut: '', address: '' },
  mexico: { name: '', rfc: '', address: '' },
};

// ============================================================
// Settings principal
// ============================================================
function Settings() {
  const { Ico } = window.NiuroUI;
  const [tab, setTab] = useState('plantillas');
  const [voice, setVoice] = useState(DEFAULT_VOICE);
  const [entities, setEntities] = useState(DEFAULT_ENTITIES);
  const [fx, setFx] = useState(window.NiuroFX?.rates || {});
  const [health, setHealth] = useState(null);
  const [savingKey, setSavingKey] = useState(null);
  const [savedAt, setSavedAt] = useState(null);
  const [cssModal, setCssModal] = useState(null);

  // Cargar todo desde KV
  useEffect(() => {
    if (!window.NiuroAPI || !window.NiuroAPI.isAvailable) return;
    window.NiuroAPI.getSetting('voice', DEFAULT_VOICE).then(
      (v) => v && setVoice({ ...DEFAULT_VOICE, ...v })
    );
    window.NiuroAPI.getSetting('entities', DEFAULT_ENTITIES).then(
      (e) => e && setEntities({ ...DEFAULT_ENTITIES, ...e })
    );
    window.NiuroAPI.getSetting('fx_overrides', null).then((f) => {
      if (f) {
        window.NiuroFX?.setRates(f);
        setFx(window.NiuroFX?.rates || {});
      }
    });
    window.NiuroAPI.getHealth().then(setHealth);
  }, []);

  async function persist(key, value) {
    setSavingKey(key);
    try {
      await window.NiuroAPI.saveSetting(key, value);
      setSavedAt(new Date());
      if (key === 'fx_overrides') window.NiuroFX?.setRates(value);
    } catch (e) {
      (window.NiuroLog || console).warn('[settings] save error:', e);
    } finally {
      setSavingKey(null);
    }
  }

  function SavingBadge({ k }) {
    if (savingKey === k) return <span className="settings-saving">Guardando…</span>;
    if (savedAt && savingKey === null) return <span className="settings-saved">Guardado</span>;
    return null;
  }

  return (
    <>
      <div className="topbar">
        <div>
          <div className="crumb">workspace · ajustes</div>
          <h1>Ajustes</h1>
        </div>
      </div>

      <div className="settings-tabs">
        {[
          { id: 'plantillas', label: 'Plantillas' },
          { id: 'voice', label: 'Voz y tono' },
          { id: 'entities', label: 'Razones sociales' },
          { id: 'fx', label: 'Tipo de cambio' },
          { id: 'ai', label: 'IA y backend' },
        ].map((t) => (
          <button
            key={t.id}
            className={`settings-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="content">
        {/* =================== PLANTILLAS =================== */}
        {tab === 'plantillas' && (
          <div className="settings-section">
            <h3>Plantillas embebidas</h3>
            <div className="sub">
              El CSS y la estructura de cada propuesta vive dentro del cotizador. La fuente real es{' '}
              <code>js/proposal-css.js</code>; editarla requiere un PR. Aquí solo puedes
              inspeccionar el HTML actual.
            </div>

            <div className="settings-card">
              <div className="ico">
                <Ico.UserPlus />
              </div>
              <div className="body">
                <strong>Staff Augmentation · v4</strong>
                <span>
                  5 páginas A4 · blue-box · 4+6 cards · roadmap × 4 tramos · equipo + riesgos ·
                  condiciones + absorción. Logo Niuro inline, fitScript con zoom adaptive.
                </span>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setCssModal('staff-aug')}>
                <Ico.Edit /> Ver CSS
              </button>
            </div>
            <div className="settings-card">
              <div
                className="ico"
                style={{ color: '#8A6500', background: 'var(--niuro-gold-subtle)' }}
              >
                <Ico.Bolt />
              </div>
              <div className="body">
                <strong>Project Sprint · v4</strong>
                <span>
                  5 páginas A4 · pricing cerrado con hitos · entregables por sprint · roadmap por
                  tramos. Misma CSS print engine que Staff Aug.
                </span>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setCssModal('sprint')}>
                <Ico.Edit /> Ver CSS
              </button>
            </div>
          </div>
        )}

        {/* =================== VOZ Y TONO =================== */}
        {tab === 'voice' && (
          <div className="settings-section">
            <h3>
              Voz y tono <SavingBadge k="voice" />
            </h3>
            <div className="sub">
              Reglas que el cotizador respeta al generar narrativa. Cambios se persisten en KV y
              aplican a la próxima generación.
            </div>

            <div style={{ marginTop: 16 }}>
              <label className="field-label">Voz (descripción del autor)</label>
              <textarea
                className="field-textarea"
                rows={3}
                value={voice.voiceLine}
                onChange={(e) => setVoice({ ...voice, voiceLine: e.target.value })}
                onBlur={() => persist('voice', voice)}
              />
            </div>
            <div style={{ marginTop: 16 }}>
              <label className="field-label">Palabras prohibidas (separadas por coma)</label>
              <textarea
                className="field-textarea"
                rows={3}
                value={voice.banned}
                onChange={(e) => setVoice({ ...voice, banned: e.target.value })}
                onBlur={() => persist('voice', voice)}
              />
              <div style={{ fontSize: 11, color: 'var(--niuro-warm-gray)', marginTop: 6 }}>
                El backend reemplaza estas palabras automáticamente en cleanVoice() antes de
                devolver el JSON al frontend.
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <label className="field-label">Reglas no negociables</label>
              <textarea
                className="field-textarea"
                rows={4}
                value={voice.rules}
                onChange={(e) => setVoice({ ...voice, rules: e.target.value })}
                onBlur={() => persist('voice', voice)}
              />
            </div>
          </div>
        )}

        {/* =================== RAZONES SOCIALES =================== */}
        {tab === 'entities' && (
          <div className="settings-section">
            <h3>
              Razones sociales para facturar <SavingBadge k="entities" />
            </h3>
            <div className="sub">
              Niuro factura desde Chile o México según el cliente. Aparece en las condiciones
              comerciales de cada propuesta. Si dejas vacío, la propuesta mostrará "Pendiente por
              confirmar".
            </div>

            <div className="entity-card">
              <strong>Niuro Chile</strong>
              <div className="row-grid">
                <div>
                  <label className="field-label">Razón social</label>
                  <input
                    className="field-input"
                    value={entities.chile.name || ''}
                    placeholder="Ej. Niuro Chile SpA"
                    onChange={(e) =>
                      setEntities({
                        ...entities,
                        chile: { ...entities.chile, name: e.target.value },
                      })
                    }
                    onBlur={() => persist('entities', entities)}
                  />
                </div>
                <div>
                  <label className="field-label">RUT</label>
                  <input
                    className="field-input"
                    value={entities.chile.rut || ''}
                    placeholder="Ej. 77.123.456-7"
                    onChange={(e) =>
                      setEntities({
                        ...entities,
                        chile: { ...entities.chile, rut: e.target.value },
                      })
                    }
                    onBlur={() => persist('entities', entities)}
                  />
                </div>
              </div>
              <label className="field-label" style={{ marginTop: 10 }}>
                Dirección
              </label>
              <input
                className="field-input"
                value={entities.chile.address || ''}
                placeholder="Ej. Av. Apoquindo 4501, Las Condes, Santiago"
                onChange={(e) =>
                  setEntities({
                    ...entities,
                    chile: { ...entities.chile, address: e.target.value },
                  })
                }
                onBlur={() => persist('entities', entities)}
              />
            </div>

            <div className="entity-card" style={{ marginTop: 16 }}>
              <strong>Niuro México</strong>
              <div className="row-grid">
                <div>
                  <label className="field-label">Razón social</label>
                  <input
                    className="field-input"
                    value={entities.mexico.name || ''}
                    placeholder="Ej. Niuro México S.A. de C.V."
                    onChange={(e) =>
                      setEntities({
                        ...entities,
                        mexico: { ...entities.mexico, name: e.target.value },
                      })
                    }
                    onBlur={() => persist('entities', entities)}
                  />
                </div>
                <div>
                  <label className="field-label">RFC</label>
                  <input
                    className="field-input"
                    value={entities.mexico.rfc || ''}
                    placeholder="Ej. NIU240310XX0"
                    onChange={(e) =>
                      setEntities({
                        ...entities,
                        mexico: { ...entities.mexico, rfc: e.target.value },
                      })
                    }
                    onBlur={() => persist('entities', entities)}
                  />
                </div>
              </div>
              <label className="field-label" style={{ marginTop: 10 }}>
                Dirección
              </label>
              <input
                className="field-input"
                value={entities.mexico.address || ''}
                placeholder="Ej. Av. Insurgentes Sur 1602, CDMX"
                onChange={(e) =>
                  setEntities({
                    ...entities,
                    mexico: { ...entities.mexico, address: e.target.value },
                  })
                }
                onBlur={() => persist('entities', entities)}
              />
            </div>
          </div>
        )}

        {/* =================== TIPO DE CAMBIO =================== */}
        {tab === 'fx' && (
          <div className="settings-section">
            <h3>
              Tipo de cambio referencial <SavingBadge k="fx_overrides" />
            </h3>
            <div className="sub">
              Conversión usada en el stat "Pipeline activo USD" y en cualquier agregado del
              dashboard. Valores referenciales, edita si el FX cambia mucho.
            </div>

            <div className="fx-grid">
              {['CLP', 'MXN', 'EUR', 'COP', 'PEN', 'ARS', 'BRL'].map((cur) => (
                <div key={cur}>
                  <label className="field-label">1 {cur} =</label>
                  <input
                    className="field-input"
                    type="number"
                    step="0.00001"
                    value={fx[cur] ?? ''}
                    placeholder={String(window.NiuroFX?.DEFAULT_RATES[cur] ?? 0)}
                    onChange={(e) => setFx({ ...fx, [cur]: parseFloat(e.target.value) || 0 })}
                    onBlur={() => persist('fx_overrides', fx)}
                  />
                  <div style={{ fontSize: 11, color: 'var(--niuro-warm-gray)', marginTop: 4 }}>
                    USD · 1 USD = {fx[cur] > 0 ? (1 / fx[cur]).toFixed(2) : '—'} {cur}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* =================== IA Y BACKEND =================== */}
        {tab === 'ai' && (
          <div className="settings-section">
            <h3>IA y backend</h3>
            <div className="sub">
              Estado en vivo del backend. Si algo está en rojo, el cotizador puede no funcionar
              bien.
            </div>

            <div className="settings-card">
              <div className="ico">
                <Ico.Sparkles />
              </div>
              <div className="body">
                <strong>Modelo · Groq · Llama 3.3 70B Versatile</strong>
                <span>
                  Generación principal (modo turbo, refine). Compresión vía Llama 3.1 8B Instant si
                  la transcripción excede 12k TPM.
                </span>
              </div>
              <span className={`prop-status ${health?.checks?.groq ? 'signed' : 'draft'}`}>
                <span className="dot"></span>
                {health?.checks?.groq ? 'Conectado' : 'Falta GROQ_API_KEY'}
              </span>
            </div>

            <div className="settings-card" style={{ marginTop: 12 }}>
              <div className="ico" style={{ color: '#0c4a6e', background: '#e0f2fe' }}>
                KV
              </div>
              <div className="body">
                <strong>Storage · Upstash for Redis</strong>
                <span>
                  {health?.checks?.kv
                    ? `Conectado · latencia ${health.checks.kvLatencyMs}ms`
                    : 'No configurado · las propuestas no se comparten entre founders'}
                </span>
              </div>
              <span className={`prop-status ${health?.checks?.kv ? 'signed' : 'draft'}`}>
                <span className="dot"></span>
                {health?.checks?.kv ? 'OK' : 'Sin KV'}
              </span>
            </div>

            {health?.timestamp && (
              <div
                style={{
                  fontSize: 11,
                  color: 'var(--niuro-warm-gray)',
                  marginTop: 16,
                  fontFamily: 'var(--font-mono)',
                }}
              >
                Último chequeo: {new Date(health.timestamp).toLocaleString('es')}
              </div>
            )}
          </div>
        )}
      </div>

      {cssModal && <CssViewerModal mode={cssModal} onClose={() => setCssModal(null)} />}
    </>
  );
}

// ============================================================
// CSS Viewer Modal (read-only)
// ============================================================
function CssViewerModal({ mode, onClose }) {
  const css = window.NIURO_PROPOSAL_CSS || '/* CSS no disponible */';
  return (
    <div
      className="cmdk-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmdk-modal" style={{ maxWidth: 780, maxHeight: '80vh' }}>
        <div className="cmdk-input-wrap" style={{ padding: '14px 18px' }}>
          <strong style={{ fontSize: 14, color: 'var(--niuro-navy)' }}>
            CSS · {mode === 'sprint' ? 'Project Sprint v4' : 'Staff Augmentation v4'}
          </strong>
          <button
            className="cmdk-esc"
            onClick={onClose}
            style={{ marginLeft: 'auto', cursor: 'pointer' }}
          >
            ESC
          </button>
        </div>
        <pre
          style={{
            overflow: 'auto',
            padding: '0 18px 18px',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            lineHeight: 1.5,
            color: 'var(--niuro-navy)',
            maxHeight: '60vh',
            margin: 0,
          }}
        >
          {css}
        </pre>
      </div>
    </div>
  );
}

// ============================================================
// Team v3 — Diseño limpio al nivel Linear / Stripe
// ============================================================

const CLOSE_PROB_TEAM = {
  draft: 10,
  sent: 30,
  'in-review': 50,
  negotiation: 70,
  signed: 100,
  lost: 0,
  archived: 0,
};
const STATUS_COLORS_TEAM = {
  draft: '#D97706',
  sent: '#2563EB',
  'in-review': '#4338CA',
  negotiation: '#7C3AED',
  signed: '#059669',
  lost: '#DC2626',
};
const MEMBER_COLORS = ['#3B5FE5', '#0891B2', '#059669', '#7C3AED', '#B8870E', '#DC2626'];
const PIPELINE_STATUSES = ['draft', 'sent', 'in-review', 'negotiation'];
const TEAM_DAY = 86400000;

function teamRelDate(iso) {
  if (!iso) return '';
  const diff = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diff)) return '';
  if (diff < 60000) return 'ahora';
  if (diff < 3600000) return `hace ${Math.round(diff / 60000)} min`;
  if (diff < 86400000) return `hace ${Math.round(diff / 3600000)} h`;
  if (diff < 7 * 86400000) return `hace ${Math.round(diff / 86400000)} d`;
  return new Date(iso).toLocaleDateString('es', { day: 'numeric', month: 'short' });
}

// ── MemberCard v3 ─────────────────────────────────────────────
function MemberCard({ member: m, color, expanded, onToggle, FX, setRoute, totalPipeline }) {
  const { StatusBadge } = window.NiuroUI;
  const Labels = window.STATUS_LABELS || {};

  const pipelinePct = totalPipeline > 0 ? Math.min((m.pipelineUSD / totalPipeline) * 100, 100) : 0;
  const winColor =
    m.winRate === null
      ? 'var(--niuro-warm-gray)'
      : m.winRate >= 0.6
        ? '#059669'
        : m.winRate >= 0.3
          ? '#D97706'
          : '#DC2626';

  const activeStatusPills = Object.entries(Labels).filter(
    ([k]) => k !== 'archived' && (m.byStatus[k] || 0) > 0
  );

  return (
    <div className="tm-card">
      {/* ── Avatar + name + 3 stats en una sola fila ── */}
      <div className="tm-main">
        <div
          className="tm-avatar"
          style={{
            background: color + '15',
            color: color,
            boxShadow: `inset 0 0 0 2px ${color}35`,
          }}
        >
          {m.name.charAt(0).toUpperCase()}
        </div>

        <div className="tm-identity">
          <div className="tm-name">
            {m.recentCount > 0 && <span className="tm-live-dot" />}
            {m.name}
          </div>
          <div className="tm-meta-line">
            {m.total} {m.total === 1 ? 'propuesta' : 'propuestas'}
            {m.lastActivity ? ` · ${teamRelDate(m.lastActivity)}` : ''}
          </div>
        </div>

        {/* Stats: 3 números alineados a la derecha, separados por líneas finas */}
        <div className="tm-stats">
          <div className="tm-stat">
            <span
              className="tm-stat-val"
              style={{
                color: m.pipelineUSD > 0 ? 'var(--niuro-cobalt)' : 'var(--niuro-warm-gray)',
              }}
            >
              {m.pipelineUSD > 0 ? FX?.formatUSD(m.pipelineUSD) || '$0' : '—'}
            </span>
            <span className="tm-stat-lbl">pipeline</span>
          </div>
          <div className="tm-stat-divider" />
          <div className="tm-stat">
            <span
              className="tm-stat-val"
              style={{ color: m.byStatus.signed > 0 ? '#059669' : 'var(--niuro-warm-gray)' }}
            >
              {m.byStatus.signed}
            </span>
            <span className="tm-stat-lbl">firmadas</span>
          </div>
          <div className="tm-stat-divider" />
          <div className="tm-stat">
            <span className="tm-stat-val" style={{ color: winColor }}>
              {m.winRate !== null ? `${Math.round(m.winRate * 100)}%` : '—'}
            </span>
            <span className="tm-stat-lbl">win rate</span>
          </div>
        </div>
      </div>

      {/* ── Barra de contribución al pipeline (2px, sutil) ── */}
      {totalPipeline > 0 && (
        <div className="tm-bar-track">
          <div className="tm-bar-fill" style={{ width: `${pipelinePct}%`, background: color }} />
        </div>
      )}

      {/* ── Footer: pills de estado + botón expand ── */}
      <div className="tm-footer">
        <div className="tm-pills">
          {activeStatusPills.length > 0 ? (
            activeStatusPills.map(([k, v]) => (
              <span key={k} className="tm-pill">
                <span
                  style={{
                    display: 'inline-block',
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: STATUS_COLORS_TEAM[k] || '#9CA3AF',
                    marginRight: 5,
                    flexShrink: 0,
                  }}
                />
                {m.byStatus[k]} {v}
              </span>
            ))
          ) : (
            <span style={{ fontSize: 12, color: 'var(--niuro-warm-gray)' }}>
              Sin actividad reciente
            </span>
          )}
        </div>
        <button className="tm-expand-link" onClick={onToggle}>
          {expanded ? 'Ocultar ▲' : `${m.total} propuesta${m.total !== 1 ? 's' : ''} ▾`}
        </button>
      </div>

      {/* ── Lista de propuestas expandida ── */}
      {expanded && (
        <div className="tm-props">
          {m.proposals.slice(0, 8).map((p) => (
            <div
              key={p.id}
              className="tm-prop"
              onClick={() => setRoute && setRoute({ name: 'builder', proposalId: p.id })}
            >
              <StatusBadge status={p.status} />
              <div className="tm-prop-info">
                <span className="tm-prop-client">{p.client?.name || 'Sin cliente'}</span>
                <span className="tm-prop-title">{p.title || p.role || '—'}</span>
              </div>
              <span className="tm-prop-val">{FX?.formatUSD(FX?.proposalToUSD(p)) || '—'}</span>
              <span className="tm-prop-date">{teamRelDate(p.updatedAt || p.createdAt)}</span>
            </div>
          ))}
          {m.proposals.length > 8 && (
            <button
              className="tm-see-all"
              onClick={() => setRoute && setRoute({ name: 'dashboard' })}
            >
              Ver todas en el dashboard →
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// ── Team principal ─────────────────────────────────────────────
function Team({ proposals, setRoute }) {
  const { Ico } = window.NiuroUI;
  const FX = window.NiuroFX;

  const [sortBy, setSortBy] = useState('pipeline');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState(null);

  const { members, aggregate } = useMemo(() => {
    const map = new Map();
    const all = proposals || [];

    all.forEach((p) => {
      const name = (p.owner || 'Anónimo').trim();
      if (!map.has(name)) {
        map.set(name, {
          name,
          total: 0,
          byStatus: {
            draft: 0,
            sent: 0,
            'in-review': 0,
            negotiation: 0,
            signed: 0,
            lost: 0,
            archived: 0,
          },
          open: 0,
          pipelineUSD: 0,
          signedUSD: 0,
          mrrUSD: 0,
          forecast: 0,
          winRate: null,
          avgTicket: 0,
          recentCount: 0,
          lastActivity: null,
          proposals: [],
        });
      }
      const m = map.get(name);
      m.total += 1;
      m.proposals.push(p);
      if (m.byStatus[p.status] !== undefined) m.byStatus[p.status] += 1;

      const usd = FX?.proposalToUSD(p) || 0;
      if (PIPELINE_STATUSES.includes(p.status)) {
        m.open += 1;
        m.pipelineUSD += usd;
        m.forecast += (usd * (CLOSE_PROB_TEAM[p.status] || 10)) / 100;
      }
      if (p.status === 'signed') m.signedUSD += usd;
      if (p.mode === 'staff-aug' && p.status === 'signed') m.mrrUSD += usd / 12;

      const t = p.updatedAt || p.createdAt;
      if (t && (!m.lastActivity || t > m.lastActivity)) m.lastActivity = t;
      if (t && Date.now() - new Date(t).getTime() < 7 * TEAM_DAY) m.recentCount += 1;
    });

    const list = Array.from(map.values()).map((m) => {
      const closed = m.byStatus.signed + m.byStatus.lost;
      m.winRate = closed > 0 ? m.byStatus.signed / closed : null;
      m.avgTicket = m.byStatus.signed > 0 ? m.signedUSD / m.byStatus.signed : 0;
      m.proposals.sort((a, b) =>
        (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')
      );
      return m;
    });

    const filtered = query
      ? list.filter((m) => m.name.toLowerCase().includes(query.toLowerCase()))
      : list;

    filtered.sort((a, b) => {
      if (sortBy === 'pipeline') return b.pipelineUSD - a.pipelineUSD;
      if (sortBy === 'firmadas') return b.byStatus.signed - a.byStatus.signed;
      if (sortBy === 'winrate') return (b.winRate ?? -1) - (a.winRate ?? -1);
      return (b.lastActivity || '').localeCompare(a.lastActivity || '');
    });

    const aggregate = {
      totalPipeline: list.reduce((s, m) => s + m.pipelineUSD, 0),
      totalSigned: list.reduce((s, m) => s + m.signedUSD, 0),
      totalMrr: list.reduce((s, m) => s + m.mrrUSD, 0),
      totalFirmadas: list.reduce((s, m) => s + m.byStatus.signed, 0),
      totalLost: list.reduce((s, m) => s + m.byStatus.lost, 0),
    };
    const totalClosed = aggregate.totalFirmadas + aggregate.totalLost;
    aggregate.winRate = totalClosed > 0 ? aggregate.totalFirmadas / totalClosed : null;

    return { members: filtered, aggregate };
  }, [proposals, query, sortBy, FX]);

  const sortTabs = [
    { id: 'pipeline', label: 'Pipeline' },
    { id: 'firmadas', label: 'Firmadas' },
    { id: 'winrate', label: 'Win rate' },
    { id: 'actividad', label: 'Actividad' },
  ];

  const wrColor =
    aggregate.winRate === null
      ? 'inherit'
      : aggregate.winRate >= 0.6
        ? '#059669'
        : aggregate.winRate >= 0.3
          ? '#D97706'
          : '#DC2626';

  return (
    <div className="team-view">
      {/* ── Topbar ── */}
      <div className="topbar">
        <div>
          <div className="crumb">workspace · equipo</div>
          <h1>Equipo</h1>
        </div>
      </div>

      {/* ── Meta bar: aggregate one-liner + search + sort ── */}
      <div className="tm-meta-bar">
        <div className="tm-agg-line">
          <strong>{FX?.formatUSD(aggregate.totalPipeline) || '$0'}</strong> en pipeline
          <span className="tm-sep">·</span>
          <strong>{aggregate.totalFirmadas}</strong> firmadas
          <span className="tm-sep">·</span>
          <strong style={{ color: wrColor }}>
            {aggregate.winRate !== null ? `${Math.round(aggregate.winRate * 100)}%` : '—'}
          </strong>{' '}
          win rate
          {aggregate.totalMrr > 0 && (
            <>
              <span className="tm-sep">·</span>
              <strong style={{ color: '#D97706' }}>{FX?.formatUSD(aggregate.totalMrr)}</strong> MRR
            </>
          )}
          <span className="tm-sep">·</span>
          <span style={{ color: 'var(--niuro-warm-gray)' }}>
            {(proposals || []).length} propuesta{(proposals || []).length !== 1 ? 's' : ''} en total
          </span>
        </div>
        <div className="tm-toolbar-right">
          <div className="toolbar-search">
            <Ico.Search />
            <input placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} />
            {query && (
              <button className="search-clear" onClick={() => setQuery('')}>
                <Ico.X />
              </button>
            )}
          </div>
          <div className="team-sort-tabs">
            {sortTabs.map((t) => (
              <button
                key={t.id}
                className={`team-sort-tab ${sortBy === t.id ? 'active' : ''}`}
                onClick={() => setSortBy(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Lista de cards ── */}
      {members.length === 0 ? (
        <div style={{ padding: '48px 40px' }}>
          <div
            className="empty"
            style={{
              background: 'var(--niuro-white)',
              borderRadius: 14,
              padding: 40,
              maxWidth: 460,
            }}
          >
            <div>
              <Ico.Users />
            </div>
            {!query ? (
              <>
                <strong>Aún no hay propuestas en el equipo.</strong>
                <p style={{ margin: '6px 0 14px', fontSize: 13 }}>
                  Cuando alguien cree la primera, aparecerá acá con sus stats reales.
                </p>
                <button
                  className="btn btn-primary"
                  onClick={() => setRoute && setRoute({ name: 'builder' })}
                >
                  <Ico.Plus /> Crear primera propuesta
                </button>
              </>
            ) : (
              <>
                <strong>Sin resultados para "{query}"</strong>
                <p style={{ margin: '6px 0 0', fontSize: 13 }}>
                  Intenta con otro nombre de miembro.
                </p>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="tm-list">
          {members.map((m, i) => (
            <MemberCard
              key={m.name}
              member={m}
              color={MEMBER_COLORS[i % MEMBER_COLORS.length]}
              expanded={expandedId === m.name}
              onToggle={() => setExpandedId((prev) => (prev === m.name ? null : m.name))}
              FX={FX}
              setRoute={setRoute}
              totalPipeline={aggregate.totalPipeline}
            />
          ))}
        </div>
      )}

      <div className="tm-hint">
        Aparece automáticamente quien crea propuestas. Para unirte, crea una propuesta con tu
        nombre.
      </div>
    </div>
  );
}

window.NiuroSettings = Settings;
window.NiuroTeam = Team;
