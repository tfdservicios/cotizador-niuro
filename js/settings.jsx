/* global React */
const { useState, useEffect, useMemo } = React;

// ============================================================
// Defaults para settings (si KV no tiene nada guardado todavía)
// ============================================================
const DEFAULT_VOICE = {
  voiceLine: "Tomás Ffrench-Davis, MD Niuro México. Founder chileno en CDMX, 15 años emprendiendo. Habla founder a founder, no consultora. Primera persona plural ('nosotros', 'proponemos'). Cercano, cálido, con onda. Vulnerable cuando cabe.",
  banned: "potenciar, robusto, transformador, seamless, sinergias, crucial, llevar al siguiente nivel, adicionalmente, leverage, empower, en resumen, profundamente, sin lugar a dudas, soluciones innovadoras",
  rules: "• Nada de guion largo (—). Usa puntos, comas, dos puntos, paréntesis.\n• Tuteo siempre. Nombre de pila.\n• Cards máximo 32 palabras y 2 frases.\n• Si falta un dato, escribe 'Pendiente por confirmar', nunca inventes.",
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
    window.NiuroAPI.getSetting('voice', DEFAULT_VOICE).then((v) => v && setVoice({ ...DEFAULT_VOICE, ...v }));
    window.NiuroAPI.getSetting('entities', DEFAULT_ENTITIES).then((e) => e && setEntities({ ...DEFAULT_ENTITIES, ...e }));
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
      console.warn('[settings] save error:', e);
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
          <button key={t.id} className={`settings-tab ${tab === t.id ? 'active' : ''}`} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="content">

        {/* =================== PLANTILLAS =================== */}
        {tab === 'plantillas' && (
          <div className="settings-section">
            <h3>Plantillas embebidas</h3>
            <div className="sub">El CSS y la estructura de cada propuesta vive dentro del cotizador. La fuente real es <code>js/proposal-css.js</code>; editarla requiere un PR. Aquí solo puedes inspeccionar el HTML actual.</div>

            <div className="settings-card">
              <div className="ico"><Ico.UserPlus /></div>
              <div className="body">
                <strong>Staff Augmentation · v4</strong>
                <span>5 páginas A4 · blue-box · 4+6 cards · roadmap × 4 tramos · equipo + riesgos · condiciones + absorción. Logo Niuro inline, fitScript con zoom adaptive.</span>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setCssModal('staff-aug')}><Ico.Edit /> Ver CSS</button>
            </div>
            <div className="settings-card">
              <div className="ico" style={{ color: '#8A6500', background: 'var(--niuro-gold-subtle)' }}><Ico.Bolt /></div>
              <div className="body">
                <strong>Project Sprint · v4</strong>
                <span>5 páginas A4 · pricing cerrado con hitos · entregables por sprint · roadmap por tramos. Misma CSS print engine que Staff Aug.</span>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={() => setCssModal('sprint')}><Ico.Edit /> Ver CSS</button>
            </div>
          </div>
        )}

        {/* =================== VOZ Y TONO =================== */}
        {tab === 'voice' && (
          <div className="settings-section">
            <h3>Voz y tono <SavingBadge k="voice" /></h3>
            <div className="sub">Reglas que el cotizador respeta al generar narrativa. Cambios se persisten en KV y aplican a la próxima generación.</div>

            <div style={{ marginTop: 16 }}>
              <label className="field-label">Voz (descripción del autor)</label>
              <textarea
                className="field-textarea" rows={3}
                value={voice.voiceLine}
                onChange={(e) => setVoice({ ...voice, voiceLine: e.target.value })}
                onBlur={() => persist('voice', voice)}
              />
            </div>
            <div style={{ marginTop: 16 }}>
              <label className="field-label">Palabras prohibidas (separadas por coma)</label>
              <textarea
                className="field-textarea" rows={3}
                value={voice.banned}
                onChange={(e) => setVoice({ ...voice, banned: e.target.value })}
                onBlur={() => persist('voice', voice)}
              />
              <div style={{ fontSize: 11, color: 'var(--niuro-warm-gray)', marginTop: 6 }}>
                El backend reemplaza estas palabras automáticamente en cleanVoice() antes de devolver el JSON al frontend.
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <label className="field-label">Reglas no negociables</label>
              <textarea
                className="field-textarea" rows={4}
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
            <h3>Razones sociales para facturar <SavingBadge k="entities" /></h3>
            <div className="sub">Niuro factura desde Chile o México según el cliente. Aparece en las condiciones comerciales de cada propuesta. Si dejas vacío, la propuesta mostrará "Pendiente por confirmar".</div>

            <div className="entity-card">
              <strong>Niuro Chile</strong>
              <div className="row-grid">
                <div>
                  <label className="field-label">Razón social</label>
                  <input className="field-input" value={entities.chile.name || ''} placeholder="Ej. Niuro Chile SpA"
                    onChange={(e) => setEntities({ ...entities, chile: { ...entities.chile, name: e.target.value } })}
                    onBlur={() => persist('entities', entities)} />
                </div>
                <div>
                  <label className="field-label">RUT</label>
                  <input className="field-input" value={entities.chile.rut || ''} placeholder="Ej. 77.123.456-7"
                    onChange={(e) => setEntities({ ...entities, chile: { ...entities.chile, rut: e.target.value } })}
                    onBlur={() => persist('entities', entities)} />
                </div>
              </div>
              <label className="field-label" style={{ marginTop: 10 }}>Dirección</label>
              <input className="field-input" value={entities.chile.address || ''} placeholder="Ej. Av. Apoquindo 4501, Las Condes, Santiago"
                onChange={(e) => setEntities({ ...entities, chile: { ...entities.chile, address: e.target.value } })}
                onBlur={() => persist('entities', entities)} />
            </div>

            <div className="entity-card" style={{ marginTop: 16 }}>
              <strong>Niuro México</strong>
              <div className="row-grid">
                <div>
                  <label className="field-label">Razón social</label>
                  <input className="field-input" value={entities.mexico.name || ''} placeholder="Ej. Niuro México S.A. de C.V."
                    onChange={(e) => setEntities({ ...entities, mexico: { ...entities.mexico, name: e.target.value } })}
                    onBlur={() => persist('entities', entities)} />
                </div>
                <div>
                  <label className="field-label">RFC</label>
                  <input className="field-input" value={entities.mexico.rfc || ''} placeholder="Ej. NIU240310XX0"
                    onChange={(e) => setEntities({ ...entities, mexico: { ...entities.mexico, rfc: e.target.value } })}
                    onBlur={() => persist('entities', entities)} />
                </div>
              </div>
              <label className="field-label" style={{ marginTop: 10 }}>Dirección</label>
              <input className="field-input" value={entities.mexico.address || ''} placeholder="Ej. Av. Insurgentes Sur 1602, CDMX"
                onChange={(e) => setEntities({ ...entities, mexico: { ...entities.mexico, address: e.target.value } })}
                onBlur={() => persist('entities', entities)} />
            </div>
          </div>
        )}

        {/* =================== TIPO DE CAMBIO =================== */}
        {tab === 'fx' && (
          <div className="settings-section">
            <h3>Tipo de cambio referencial <SavingBadge k="fx_overrides" /></h3>
            <div className="sub">Conversión usada en el stat "Pipeline activo USD" y en cualquier agregado del dashboard. Valores referenciales, edita si el FX cambia mucho.</div>

            <div className="fx-grid">
              {['CLP', 'MXN', 'EUR', 'COP', 'PEN', 'ARS', 'BRL'].map((cur) => (
                <div key={cur}>
                  <label className="field-label">1 {cur} =</label>
                  <input className="field-input" type="number" step="0.00001"
                    value={fx[cur] ?? ''}
                    placeholder={String(window.NiuroFX?.DEFAULT_RATES[cur] ?? 0)}
                    onChange={(e) => setFx({ ...fx, [cur]: parseFloat(e.target.value) || 0 })}
                    onBlur={() => persist('fx_overrides', fx)} />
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
            <div className="sub">Estado en vivo del backend. Si algo está en rojo, el cotizador puede no funcionar bien.</div>

            <div className="settings-card">
              <div className="ico"><Ico.Sparkles /></div>
              <div className="body">
                <strong>Modelo · Groq · Llama 3.3 70B Versatile</strong>
                <span>Generación principal (modo turbo, refine). Compresión vía Llama 3.1 8B Instant si la transcripción excede 12k TPM.</span>
              </div>
              <span className={`prop-status ${health?.checks?.groq ? 'signed' : 'draft'}`}>
                <span className="dot"></span>{health?.checks?.groq ? 'Conectado' : 'Falta GROQ_API_KEY'}
              </span>
            </div>

            <div className="settings-card" style={{ marginTop: 12 }}>
              <div className="ico" style={{ color: '#0c4a6e', background: '#e0f2fe' }}>KV</div>
              <div className="body">
                <strong>Storage · Upstash for Redis</strong>
                <span>{health?.checks?.kv
                  ? `Conectado · latencia ${health.checks.kvLatencyMs}ms`
                  : 'No configurado · las propuestas no se comparten entre founders'}</span>
              </div>
              <span className={`prop-status ${health?.checks?.kv ? 'signed' : 'draft'}`}>
                <span className="dot"></span>{health?.checks?.kv ? 'OK' : 'Sin KV'}
              </span>
            </div>

            {health?.timestamp && (
              <div style={{ fontSize: 11, color: 'var(--niuro-warm-gray)', marginTop: 16, fontFamily: 'var(--font-mono)' }}>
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
    <div className="cmdk-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cmdk-modal" style={{ maxWidth: 780, maxHeight: '80vh' }}>
        <div className="cmdk-input-wrap" style={{ padding: '14px 18px' }}>
          <strong style={{ fontSize: 14, color: 'var(--niuro-navy)' }}>CSS · {mode === 'sprint' ? 'Project Sprint v4' : 'Staff Augmentation v4'}</strong>
          <button className="cmdk-esc" onClick={onClose} style={{ marginLeft: 'auto', cursor: 'pointer' }}>ESC</button>
        </div>
        <pre style={{ overflow: 'auto', padding: '0 18px 18px', fontFamily: 'var(--font-mono)', fontSize: 11, lineHeight: 1.5, color: 'var(--niuro-navy)', maxHeight: '60vh', margin: 0 }}>
          {css}
        </pre>
      </div>
    </div>
  );
}

// ============================================================
// Team tab — derivado de propuestas reales
// ============================================================
function Team({ proposals }) {
  const { Ico } = window.NiuroUI;

  const members = useMemo(() => {
    const map = new Map();
    (proposals || []).forEach((p) => {
      const name = (p.owner || 'Anónimo').trim();
      if (!map.has(name)) {
        map.set(name, {
          name,
          total: 0, open: 0, sent: 0, signed: 0, lost: 0,
          pipelineUSD: 0, signedUSD: 0,
          lastActivity: null,
        });
      }
      const m = map.get(name);
      m.total += 1;
      if (p.status === 'draft') m.open += 1;
      else if (p.status === 'sent') { m.open += 1; m.sent += 1; }
      else if (p.status === 'signed') m.signed += 1;
      else if (p.status === 'lost') m.lost += 1;
      const usd = window.NiuroFX?.proposalToUSD(p) || 0;
      if (p.status === 'draft' || p.status === 'sent') m.pipelineUSD += usd;
      if (p.status === 'signed') m.signedUSD += usd;
      const t = p.updatedAt || p.createdAt;
      if (t && (!m.lastActivity || t > m.lastActivity)) m.lastActivity = t;
    });
    const list = Array.from(map.values());
    list.sort((a, b) => (b.lastActivity || '').localeCompare(a.lastActivity || ''));
    return list;
  }, [proposals]);

  const colors = ['#FFD166', '#3B5FE5', '#16A34A', '#dc2626', '#8b5cf6', '#0891b2'];

  return (
    <>
      <div className="topbar">
        <div>
          <div className="crumb">workspace · equipo</div>
          <h1>Equipo <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--niuro-warm-gray)', marginLeft: 10, fontWeight: 400 }}>{members.length} {members.length === 1 ? 'persona' : 'personas'} activas</span></h1>
        </div>
      </div>
      <div className="settings-section">
        <div className="sub" style={{ marginBottom: 18 }}>
          Esta lista se deriva automáticamente de quién ha creado propuestas en el cotizador. No se agrega gente manualmente: si querés aparecer, crea una propuesta con tu nombre desde el sidebar.
        </div>
        {members.length === 0 ? (
          <div className="empty" style={{ background: 'var(--niuro-warm-white)', borderRadius: 12, padding: 32 }}>
            <strong>Aún no hay propuestas en el equipo.</strong>
            <p style={{ margin: '6px 0 0', fontSize: 13 }}>Cuando alguien cree la primera, aparecerá acá con sus stats reales.</p>
          </div>
        ) : members.map((m, i) => (
          <div className="settings-card team-card" key={m.name}>
            <div className="avatar" style={{ background: colors[i % colors.length], color: '#050F41' }}>{m.name.charAt(0).toUpperCase()}</div>
            <div className="body">
              <strong>{m.name}</strong>
              <span>
                {m.total} {m.total === 1 ? 'propuesta' : 'propuestas'} ·
                {m.lastActivity ? ` última actividad ${new Date(m.lastActivity).toLocaleDateString('es', { day: 'numeric', month: 'short' })}` : ' sin actividad reciente'}
              </span>
            </div>
            <div className="team-stats">
              <div><strong>{m.open}</strong><span>abiertas</span></div>
              <div><strong style={{ color: 'var(--niuro-green, #0E9F6E)' }}>{m.signed}</strong><span>firmadas</span></div>
              <div><strong>{window.NiuroFX?.formatUSD(m.pipelineUSD) || '$0'}</strong><span>pipeline</span></div>
              <div><strong style={{ color: 'var(--niuro-green, #0E9F6E)' }}>{window.NiuroFX?.formatUSD(m.signedUSD) || '$0'}</strong><span>firmado</span></div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

window.NiuroSettings = Settings;
window.NiuroTeam = Team;
