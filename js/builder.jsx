/* global React */
const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ============================================================
// CHAT STATE MACHINE
// ============================================================
const STAFF_STEPS = [
  'client_name',
  'industry',
  'country',
  'role',
  'transcript',
  'pricing',
  'notes',
  'ready',
];
const SPRINT_STEPS = [
  'client_name',
  'industry',
  'country',
  'duration',
  'start_date',
  'transcript',
  'pricing',
  'notes',
  'ready',
];

function QUESTIONS(mode) {
  const greeting =
    'Hola. Soy el cotizador de Niuro. Voy a armar tu propuesta paso a paso, y vas viendo cómo queda en el panel de la derecha. Cuando tenga lo esencial te aviso para que generemos el borrador completo con IA.';
  const common = {
    client_name: '¿Para qué cliente es la propuesta? Solo el nombre.',
    industry: 'Bacán. ¿En qué rubro / industria está {client}?',
    country: '¿En qué país opera? (Chile, México, Colombia…)',
    transcript:
      'Pégame la **transcripción** de la reunión con {client}. Mientras más completa, mejor sale el contexto. Si no tienes, escribe "sin transcripción" y seguimos.',
    notes:
      '¿Hay **notas adicionales**, PRD o descripción de cargo que quieras agregar? Si no, escribe "no" y arrancamos a generar.',
    ready: '✅ Tengo todo lo necesario. ¿Genero el borrador ahora?',
  };
  if (mode === 'staff-aug') {
    return {
      greeting,
      ...common,
      role: '¿Qué **perfil / rol** vamos a buscar para {client}? Ej: "Senior Full Stack Developer · Django + Flutter".',
      pricing:
        'Pricing del rol. Pégame: **moneda, monto mensual mínimo y máximo** (costo empresa). Ej: "CLP 4.200.000 a 4.500.000" o "USD 6500 a 7200".',
    };
  }
  return {
    greeting,
    ...common,
    duration: '¿Cuántos **meses** dura el sprint? Ej: "3 meses".',
    start_date:
      '¿Cuándo es la **fecha oficial de inicio** del sprint? Formato: AAAA-MM-DD (ej: 2026-06-15).',
    pricing:
      'Pricing del sprint. Pégame: **precio total + estructura de pagos**. Ej: "USD 13500 total. 20% al inicio el 20-abr, después 3 cuotas mensuales iguales". Si tienes fechas exactas, mejor.',
  };
}

// ============================================================
// PARSERS
// ============================================================
function parseMonthlyPricing(text) {
  let currency = 'USD';
  if (/\bCLP\b|chilenos?|pesos? chilen/i.test(text)) currency = 'CLP';
  else if (/\bMXN\b|mexican|pesos? mexic/i.test(text)) currency = 'MXN';
  else if (/\bUSD\b|d[oó]lar/i.test(text)) currency = 'USD';
  const nums = [];
  const re = /([\d][\d.,]*)/g;
  let m;
  while ((m = re.exec(text))) {
    const raw = m[1].replace(/[\.,]/g, '');
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n > 100) nums.push(n);
  }
  if (nums.length === 0) return { currency, monthlyMin: null, monthlyMax: null };
  const sorted = [...nums].sort((a, b) => a - b);
  return {
    currency,
    monthlyMin: sorted[0],
    monthlyMax: sorted[1] || null,
    iva: !/sin\s+iva/i.test(text),
  };
}

function parseSprintPricing(text) {
  let currency = 'USD';
  if (/\bCLP\b/i.test(text)) currency = 'CLP';
  else if (/\bMXN\b/i.test(text)) currency = 'MXN';
  const re = /([\d][\d.,]*)/g;
  const nums = [];
  let m;
  while ((m = re.exec(text))) {
    const raw = m[1].replace(/[\.,]/g, '');
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n >= 100) nums.push(n);
  }
  const total = nums.length ? Math.max(...nums) : null;
  return { currency, total, iva: false };
}

function buildSprintMilestones(total, startDateISO, n = 4) {
  if (!total || !startDateISO) return [];
  const setup = Math.round(total * 0.2);
  const remaining = total - setup;
  const per = Math.floor(remaining / (n - 1));
  const last = remaining - per * (n - 2);
  const milestones = [];
  const startDate = new Date(startDateISO + 'T00:00:00');
  milestones.push({ date: startDateISO, amount: setup, note: 'Setup fee · 20%' });
  for (let i = 1; i < n; i++) {
    const d = new Date(startDate);
    d.setMonth(d.getMonth() + i);
    const iso = d.toISOString().slice(0, 10);
    milestones.push({
      date: iso,
      amount: i === n - 1 ? last : per,
      note: i === n - 1 ? 'Cuota final · entrega' : `Cuota ${i}`,
    });
  }
  return milestones;
}

function formatTeamValue(pricing) {
  if (!pricing || !pricing.monthlyMin) return null;
  const c = pricing.currency || 'CLP';
  const n = pricing.monthlyMin;
  const fmt =
    c === 'USD' ? '$' + n.toLocaleString('en-US') + ' USD' : c + ' ' + n.toLocaleString('es-CL');
  return fmt + (pricing.iva !== false ? ' + IVA' : '');
}
function formatTeamValueMax(pricing) {
  if (!pricing || !pricing.monthlyMax) return null;
  const c = pricing.currency || 'CLP';
  const n = pricing.monthlyMax;
  const fmt =
    c === 'USD' ? '$' + n.toLocaleString('en-US') + ' USD' : c + ' ' + n.toLocaleString('es-CL');
  return 'Hasta ' + fmt + (pricing.iva !== false ? ' + IVA' : '');
}

function relativeDate(iso) {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  const s = Math.floor(ms / 1000);
  if (s < 60) return 'hace un momento';
  const m = Math.floor(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `hace ${h}h`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'ayer';
  if (d < 7) return `hace ${d} días`;
  return new Date(iso).toLocaleDateString('es-CL', { day: '2-digit', month: 'short' });
}

const STATUS_LABELS = {
  draft: 'Borrador',
  sent: 'Enviada',
  'in-review': 'En revisión',
  negotiation: 'Negociación',
  signed: 'Firmada',
  lost: 'Perdida',
  archived: 'Archivada',
};
const STATUS_COLORS = {
  draft: 'amber',
  sent: 'blue',
  'in-review': 'indigo',
  negotiation: 'purple',
  signed: 'green',
  lost: 'red',
  archived: 'gray',
};

// ============================================================
// PRICING EDITOR MODAL
// ============================================================
function PricingEditorModal({ proposal, onSave, onClose }) {
  const { Ico } = window.NiuroUI;
  const isStaff = proposal.mode === 'staff-aug';
  const [draft, setDraft] = useState({ ...(proposal.pricing || {}) });

  function set(key, val) {
    setDraft((p) => ({ ...p, [key]: val }));
  }

  function updateMilestone(i, key, val) {
    setDraft((p) => {
      const ms = [...(p.milestones || [])];
      ms[i] = { ...ms[i], [key]: key === 'amount' ? parseInt(val) || 0 : val };
      return { ...p, milestones: ms };
    });
  }
  function addMilestone() {
    setDraft((p) => ({
      ...p,
      milestones: [...(p.milestones || []), { date: '', amount: 0, note: 'Cuota' }],
    }));
  }
  function removeMilestone(i) {
    setDraft((p) => ({ ...p, milestones: (p.milestones || []).filter((_, j) => j !== i) }));
  }

  function handleSave() {
    onSave(draft);
    onClose();
  }

  const usdEquiv = window.NiuroFX
    ? isStaff && draft.monthlyMin
      ? `≈ ${window.NiuroFX.formatUSD(window.NiuroFX.toUSD(draft.monthlyMin, draft.currency))} / mes`
      : !isStaff && draft.total
        ? `≈ ${window.NiuroFX.formatUSD(window.NiuroFX.toUSD(draft.total, draft.currency))} total`
        : ''
    : '';

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="pricing-modal">
        <div className="pricing-modal-header">
          <h3>{isStaff ? 'Pricing Staff Augmentation' : 'Pricing Project Sprint'}</h3>
          <button className="icon-btn" onClick={onClose}>
            <Ico.X />
          </button>
        </div>

        <div className="pricing-modal-body">
          <div className="pricing-field-row">
            <label>Moneda</label>
            <select
              value={draft.currency || 'USD'}
              onChange={(e) => set('currency', e.target.value)}
            >
              <option value="USD">USD</option>
              <option value="CLP">CLP</option>
              <option value="MXN">MXN</option>
              <option value="EUR">EUR</option>
              <option value="COP">COP</option>
            </select>
          </div>

          {isStaff ? (
            <>
              <div className="pricing-field-row">
                <label>Monto mínimo mensual</label>
                <input
                  type="number"
                  value={draft.monthlyMin || ''}
                  onChange={(e) => set('monthlyMin', parseInt(e.target.value) || null)}
                  placeholder="Ej: 4200000"
                />
              </div>
              <div className="pricing-field-row">
                <label>
                  Monto máximo mensual <span className="hint">opcional</span>
                </label>
                <input
                  type="number"
                  value={draft.monthlyMax || ''}
                  onChange={(e) => set('monthlyMax', parseInt(e.target.value) || null)}
                  placeholder="Ej: 4500000"
                />
              </div>
              <div className="pricing-field-row">
                <label>IVA incluido</label>
                <label className="toggle-label">
                  <input
                    type="checkbox"
                    checked={draft.iva !== false}
                    onChange={(e) => set('iva', e.target.checked)}
                  />
                  <span>{draft.iva !== false ? 'Sí (+ IVA)' : 'No'}</span>
                </label>
              </div>
            </>
          ) : (
            <>
              <div className="pricing-field-row">
                <label>Precio total</label>
                <input
                  type="number"
                  value={draft.total || ''}
                  onChange={(e) => set('total', parseInt(e.target.value) || null)}
                  placeholder="Ej: 13500"
                />
              </div>
              <div className="pricing-field-row">
                <label>Fecha de inicio</label>
                <input
                  type="date"
                  value={draft.startDate || ''}
                  onChange={(e) => set('startDate', e.target.value)}
                />
              </div>
              <div className="pricing-milestones">
                <div className="pricing-milestones-header">
                  <span>Hitos de pago</span>
                  <button className="btn btn-ghost btn-sm" onClick={addMilestone}>
                    <Ico.Plus /> Agregar hito
                  </button>
                </div>
                {(draft.milestones || []).map((ms, i) => (
                  <div key={i} className="milestone-row">
                    <input
                      type="date"
                      value={ms.date || ''}
                      onChange={(e) => updateMilestone(i, 'date', e.target.value)}
                    />
                    <input
                      type="number"
                      value={ms.amount || ''}
                      onChange={(e) => updateMilestone(i, 'amount', e.target.value)}
                      placeholder="Monto"
                    />
                    <input
                      type="text"
                      value={ms.note || ''}
                      onChange={(e) => updateMilestone(i, 'note', e.target.value)}
                      placeholder="Nota (ej: Cuota 1)"
                    />
                    <button className="icon-btn small" onClick={() => removeMilestone(i)}>
                      <Ico.X />
                    </button>
                  </div>
                ))}
                {(!draft.milestones || draft.milestones.length === 0) &&
                  draft.total &&
                  draft.startDate && (
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ marginTop: 8 }}
                      onClick={() => {
                        set('milestones', buildSprintMilestones(draft.total, draft.startDate, 4));
                      }}
                    >
                      <Ico.Sparkles /> Auto-calcular hitos (20% + 3 cuotas)
                    </button>
                  )}
              </div>
            </>
          )}

          {usdEquiv && <div className="pricing-usd-hint">{usdEquiv}</div>}
        </div>

        <div className="pricing-modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn btn-navy" onClick={handleSave}>
            Guardar pricing
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// STATUS MODAL (fecha al marcar enviada/firmada)
// ============================================================
function StatusModal({ clientName, pendingStatus, onConfirm, onCancel }) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const label = pendingStatus === 'sent' ? 'enviada' : 'firmada';
  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="status-modal">
        <h3>Marcar como {label}</h3>
        <p>
          ¿Cuándo {pendingStatus === 'sent' ? 'enviaste' : 'se firmó'} la propuesta
          {clientName ? ` a ${clientName}` : ''}?
        </p>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <div className="status-modal-footer">
          <button className="btn btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
          <button className="btn btn-navy" onClick={() => onConfirm(date)}>
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// VERSION HISTORY DROPDOWN
// ============================================================
function VersionHistory({ proposalId, onRestore, onClose }) {
  const { Ico } = window.NiuroUI;
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(null);

  useEffect(() => {
    if (!proposalId || !window.NiuroAPI?.isAvailable) {
      setLoading(false);
      return;
    }
    window.NiuroAPI.listSnapshots(proposalId)
      .then((s) => setVersions(s || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [proposalId]);

  async function handleRestore(entry) {
    if (
      !confirm(
        `¿Restaurar la versión "${entry.name}"? Los cambios actuales se perderán si no los guardaste.`
      )
    )
      return;
    setRestoring(entry.key);
    try {
      const data = await window.NiuroAPI.getSnapshot(proposalId, entry.key);
      if (data) onRestore(data, entry.name);
    } catch (e) {
      alert('Error restaurando versión: ' + e.message);
    } finally {
      setRestoring(null);
    }
  }

  return (
    <div className="version-dropdown">
      <div className="version-dropdown-header">
        <span>Historial de versiones</span>
        <button className="icon-btn" onClick={onClose}>
          <Ico.X />
        </button>
      </div>
      {loading ? (
        <div className="version-loading">Cargando versiones…</div>
      ) : versions.length === 0 ? (
        <div className="version-empty">
          Sin versiones guardadas. Usa "Guardar versión" para crear un punto de restauración.
        </div>
      ) : (
        <div className="version-list">
          {versions.map((v) => (
            <div key={v.key} className="version-item">
              <div className="version-item-info">
                <span className="version-name">{v.name}</span>
                <span className="version-ts">{relativeDate(new Date(v.ts).toISOString())}</span>
              </div>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => handleRestore(v)}
                disabled={restoring === v.key}
              >
                {restoring === v.key ? '…' : 'Restaurar'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================
// SAVE VERSION MODAL
// ============================================================
function SaveVersionModal({ proposalId, proposal, onClose, onToast }) {
  const [name, setName] = useState(
    `Versión ${new Date().toLocaleString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`
  );
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    if (!proposalId) {
      onToast('Guarda la propuesta primero para poder versionar.', 'error');
      onClose();
      return;
    }
    if (!window.NiuroAPI?.isAvailable) {
      onToast('Las versiones requieren estar conectado al servidor.', 'error');
      onClose();
      return;
    }
    setSaving(true);
    try {
      await window.NiuroAPI.saveSnapshot(proposalId, name.trim() || 'Versión sin nombre', proposal);
      onToast(`Versión "${name.trim()}" guardada.`, 'ok');
      onClose();
    } catch (e) {
      onToast('Error guardando versión: ' + e.message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="save-version-modal">
        <h3>Guardar versión</h3>
        <p>Dale un nombre a este punto de restauración. Podrás volver a él desde el historial.</p>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave();
            if (e.key === 'Escape') onClose();
          }}
        />
        <div className="status-modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn btn-navy" onClick={handleSave} disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar versión'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// TOAST SYSTEM
// ============================================================
function ToastContainer({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type}`}>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ============================================================
// BUILDER COMPONENT
// ============================================================
function Builder({ initialProposal, setRoute, onSave, proposalCss }) {
  const { Ico, ModePill } = window.NiuroUI;
  const [proposal, setProposal] = useState(initialProposal);
  const isExisting = !!initialProposal.id;

  const Q = useMemo(() => QUESTIONS(proposal.mode), [proposal.mode]);
  const STEPS = proposal.mode === 'sprint' ? SPRINT_STEPS : STAFF_STEPS;

  // ── Chat state ───────────────────────────────────────────────
  const [step, setStep] = useState(isExisting ? 'ready' : 'client_name');
  const [messages, setMessages] = useState(() => {
    if (isExisting) {
      return [
        {
          role: 'bot',
          text: `Cargué la propuesta de **${initialProposal.client.name}**. Puedes editarla aquí, o pedirme cambios específicos al borrador en el panel de la derecha.`,
        },
      ];
    }
    return [
      { role: 'bot', text: Q.greeting },
      { role: 'bot', text: Q.client_name },
    ];
  });
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [refining, setRefining] = useState(false);
  const [generating, setGenerating] = useState(false);

  // ── UI panels ────────────────────────────────────────────────
  const [showChecklist, setShowChecklist] = useState(false);
  const [panelTab, setPanelTab] = useState('checklist'); // 'checklist' | 'notes'
  const [zoom, setZoom] = useState(0.7);
  const [view, setView] = useState('preview');
  const [layout, setLayout] = useState('split'); // 'split' | 'half' | 'full'

  // ── Turbo modal ──────────────────────────────────────────────
  const [showTurboModal, setShowTurboModal] = useState(false);
  const [turboTranscript, setTurboTranscript] = useState('');
  const [turboNotes, setTurboNotes] = useState('');
  const [turboLoading, setTurboLoading] = useState(false);
  const [turboError, setTurboError] = useState(null);
  // Cláusula de incorporación directa: opcional, configurable desde el modal turbo.
  // Si la propuesta ya tiene absorption configurado (regenerar), pre-cargar ese valor.
  const [turboAbsorptionEnabled, setTurboAbsorptionEnabled] = useState(
    !!initialProposal?.absorption?.enabled
  );
  const [turboAbsorptionInstallments, setTurboAbsorptionInstallments] = useState(
    initialProposal?.absorption?.installments || 1
  );

  // ── Status management ────────────────────────────────────────
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [pendingStatus, setPendingStatus] = useState(null);
  const statusDropdownRef = useRef(null);

  // ── Pricing editor ───────────────────────────────────────────
  const [showPricingEditor, setShowPricingEditor] = useState(false);

  // ── Version history ──────────────────────────────────────────
  const [showVersions, setShowVersions] = useState(false);
  const [showSaveVersion, setShowSaveVersion] = useState(false);
  const versionsRef = useRef(null);

  // ── Checklist AI auto-fix ────────────────────────────────────
  const [checklistAutoFix, setChecklistAutoFix] = useState({});

  // ── Deal notes ───────────────────────────────────────────────
  const [noteInput, setNoteInput] = useState('');

  // ── Inline title edit ────────────────────────────────────────
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const titleInputRef = useRef(null);

  // ── Toasts ───────────────────────────────────────────────────
  const [toasts, setToasts] = useState([]);

  // ── Auto-save ────────────────────────────────────────────────
  const [saveStatus, setSaveStatus] = useState('idle');
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const saveTimerRef = useRef(null);
  const dirtyRef = useRef(false);
  const skipFirstSaveRef = useRef(true);

  // ── Helpers ──────────────────────────────────────────────────
  function toast(msg, type = 'info') {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500);
  }

  const pushBot = (text) => setMessages((prev) => [...prev, { role: 'bot', text }]);
  const pushUser = (text, kind) => setMessages((prev) => [...prev, { role: 'user', text, kind }]);

  const updateProposal = useCallback((patch) => {
    setProposal((prev) => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      if (patch.client && patch.client.name && !next.client.initial) {
        next.client = { ...next.client, initial: next.client.name.charAt(0).toUpperCase() };
      }
      return next;
    });
  }, []);

  // Force immediate save
  async function forceSave() {
    if (!onSave) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    dirtyRef.current = false;
    setSaveStatus('saving');
    try {
      const saved = await onSave(proposal);
      if (saved?.id && saved.id !== proposal.id) {
        skipFirstSaveRef.current = true;
        setProposal((prev) => ({ ...prev, id: saved.id }));
      }
      setLastSavedAt(new Date());
      setSaveStatus('saved');
      return saved;
    } catch (e) {
      setSaveStatus('error');
      throw e;
    }
  }

  // ── Status change ────────────────────────────────────────────
  function handleStatusChange(newStatus) {
    setShowStatusDropdown(false);
    if (newStatus === 'sent' || newStatus === 'signed') {
      setPendingStatus(newStatus);
      setShowStatusModal(true);
    } else {
      updateProposal({ status: newStatus });
      const label = STATUS_LABELS[newStatus] || newStatus;
      pushBot(`Propuesta marcada como **${label}**.`);
    }
  }

  function confirmStatusChange(date) {
    const dateField = pendingStatus === 'sent' ? 'sentAt' : 'signedAt';
    updateProposal({ status: pendingStatus, [dateField]: date });
    const label = pendingStatus === 'sent' ? 'enviada' : 'firmada';
    const dateStr = date ? relativeDate(date) : 'hoy';
    pushBot(
      pendingStatus === 'sent'
        ? `Propuesta marcada como **enviada** (${date}). Si no hay respuesta en 3 días, vuélvela a abrir para hacer seguimiento.`
        : `¡Propuesta **firmada** el ${date}! Excelente cierre.`
    );
    setShowStatusModal(false);
    setPendingStatus(null);
    toast(`Propuesta ${label}. Auto-guardando…`, 'ok');
  }

  // ── Duplicate proposal ───────────────────────────────────────
  async function handleDuplicate() {
    const copy = {
      ...proposal,
      id: undefined,
      client: { ...proposal.client, name: (proposal.client.name || 'Cliente') + ' (Copia)' },
      status: 'draft',
      sentAt: undefined,
      signedAt: undefined,
      internalNotes: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      toast('Duplicando propuesta…', 'info');
      const saved = await onSave(copy);
      toast('Propuesta duplicada. Abriendo copia…', 'ok');
      setTimeout(
        () =>
          setRoute({ name: 'builder', proposal: saved || { ...copy, id: 'p-copy-' + Date.now() } }),
        1200
      );
    } catch (e) {
      toast('Error al duplicar: ' + e.message, 'error');
    }
  }

  // ── Deal notes ───────────────────────────────────────────────
  function handleAddNote() {
    const text = noteInput.trim();
    if (!text) return;
    const note = {
      id: Date.now().toString(),
      text,
      author: proposal.owner || 'Yo',
      createdAt: new Date().toISOString(),
    };
    updateProposal((prev) => ({ ...prev, internalNotes: [...(prev.internalNotes || []), note] }));
    setNoteInput('');
  }

  function removeNote(id) {
    updateProposal((prev) => ({
      ...prev,
      internalNotes: (prev.internalNotes || []).filter((n) => n.id !== id),
    }));
  }

  // ── Inline title ─────────────────────────────────────────────
  function startEditTitle() {
    setTitleDraft(proposal.client.name || '');
    setEditingTitle(true);
    setTimeout(() => titleInputRef.current?.focus(), 50);
  }

  function saveTitleEdit() {
    if (titleDraft.trim()) {
      updateProposal((prev) => ({
        ...prev,
        client: {
          ...prev.client,
          name: titleDraft.trim(),
          initial: titleDraft.trim().charAt(0).toUpperCase(),
        },
      }));
    }
    setEditingTitle(false);
  }

  // ── Version restore ──────────────────────────────────────────
  function handleRestoreVersion(data, name) {
    skipFirstSaveRef.current = true;
    setProposal(data);
    setShowVersions(false);
    pushBot(
      `Versión **"${name}"** restaurada. Revisa el preview a la derecha y guarda cuando estés conforme.`
    );
    toast(`Versión "${name}" restaurada.`, 'ok');
  }

  // ── Auto-save ────────────────────────────────────────────────
  useEffect(() => {
    if (skipFirstSaveRef.current) {
      skipFirstSaveRef.current = false;
      return;
    }
    if (!onSave) return;
    dirtyRef.current = true;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      if (!dirtyRef.current) return;
      dirtyRef.current = false;
      setSaveStatus('saving');
      try {
        const saved = await onSave(proposal);
        if (saved?.id && saved.id !== proposal.id) {
          skipFirstSaveRef.current = true;
          setProposal((prev) => ({ ...prev, id: saved.id }));
        }
        setLastSavedAt(new Date());
        setSaveStatus('saved');
      } catch (e) {
        (window.NiuroLog || console).warn('[builder] auto-save error:', e);
        setSaveStatus('error');
      }
    }, 800);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [proposal, onSave]);

  const [, setTickRefresh] = useState(0);
  useEffect(() => {
    if (saveStatus !== 'saved') return;
    const t = setInterval(() => setTickRefresh((n) => n + 1), 15000);
    return () => clearInterval(t);
  }, [saveStatus, lastSavedAt]);

  function savedAgoLabel() {
    if (!lastSavedAt) return 'ahora';
    const s = Math.round((Date.now() - lastSavedAt.getTime()) / 1000);
    if (s < 5) return 'ahora';
    if (s < 60) return `hace ${s}s`;
    const m = Math.round(s / 60);
    if (m < 60) return `hace ${m} min`;
    return lastSavedAt.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });
  }

  // ── Keyboard shortcuts ───────────────────────────────────────
  useEffect(() => {
    if (!window.NiuroShortcuts) return;
    const unreg = [
      window.NiuroShortcuts.register('mod+s', () => {
        forceSave().catch(() => {});
        return true;
      }),
      window.NiuroShortcuts.register('mod+shift+p', () => {
        setLayout((l) => (l === 'full' ? 'split' : 'full'));
        return true;
      }),
      window.NiuroShortcuts.register('mod+d', () => {
        handleDuplicate();
        return true;
      }),
      window.NiuroShortcuts.register('mod+shift+v', () => {
        setShowVersions((v) => !v);
        return true;
      }),
    ];
    return () => unreg.forEach((fn) => fn && fn());
  }, [proposal, onSave]);

  // Close dropdowns on outside click
  useEffect(() => {
    function onClickOutside(e) {
      if (statusDropdownRef.current && !statusDropdownRef.current.contains(e.target)) {
        setShowStatusDropdown(false);
      }
      if (versionsRef.current && !versionsRef.current.contains(e.target)) {
        setShowVersions(false);
      }
    }
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // ── Turbo modal shortcuts ────────────────────────────────────
  useEffect(() => {
    if (!showTurboModal) return;
    function onKey(e) {
      if (e.key === 'Escape' && !turboLoading) setShowTurboModal(false);
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key === 'Enter' &&
        !turboLoading &&
        turboTranscript.length >= 80
      ) {
        e.preventDefault();
        runTurboGenerate();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showTurboModal, turboLoading, turboTranscript]);

  // ── Live preview ─────────────────────────────────────────────
  const proposalHtml = useMemo(() => {
    return window.NiuroTemplates.renderDocumentStandalone(proposal, proposalCss || '');
  }, [proposal, proposalCss]);

  // Dynamic page count
  const pageCount = useMemo(() => {
    return (proposalHtml.match(/<div class="page"/g) || []).length || 5;
  }, [proposalHtml]);

  // ── Smart refinement chips ───────────────────────────────────
  const refinementChips = useMemo(() => {
    if (!proposal.generated) return null;
    const chips = [];
    if (proposalHtml.includes('class="pending"')) chips.push('Completar campos pendientes');
    if (proposal.mode === 'staff-aug') chips.push('Destacar velocidad de placement');
    else chips.push('Reforzar entregables concretos');
    chips.push('Subir tono competitivo');
    chips.push('Agregar riesgo de presupuesto');
    if (proposal.summary && proposal.summary.split(/\s+/).length > 180)
      chips.push('Acortar el resumen');
    return chips.slice(0, 4);
  }, [proposal.generated, proposal.mode, proposal.summary, proposalHtml]);

  // ── AI Recommendations ───────────────────────────────────────
  const recommendations = useMemo(() => {
    if (!proposal.generated) return [];
    const recs = [];
    if (!proposal.transcript || proposal.transcript.length < 50) {
      recs.push({
        id: 'no-transcript',
        icon: '📋',
        text: 'Sin transcripción: el contexto y las cards son genéricos.',
        action: 'Agregar transcripción',
        onClick: () => setShowTurboModal(true),
      });
    }
    const pricing = proposal.pricing || {};
    const hasPricing = proposal.mode === 'staff-aug' ? !!pricing.monthlyMin : !!pricing.total;
    if (!hasPricing) {
      recs.push({
        id: 'no-pricing',
        icon: '💰',
        text: 'Sin pricing: el cliente no puede evaluar la viabilidad.',
        action: 'Editar pricing',
        onClick: () => setShowPricingEditor(true),
      });
    }
    if (proposal.status === 'draft' && proposal.createdAt) {
      const daysSince = (Date.now() - new Date(proposal.createdAt).getTime()) / 86400000;
      if (daysSince >= 7) {
        recs.push({
          id: 'old-draft',
          icon: '⏰',
          text: `${Math.floor(daysSince)} días en borrador. ¿La enviamos?`,
          action: 'Marcar como enviada',
          onClick: () => handleStatusChange('sent'),
        });
      }
    }
    const pendingCount = (proposalHtml.match(/class="pending"/g) || []).length;
    if (pendingCount > 2) {
      recs.push({
        id: 'many-pending',
        icon: '⚠️',
        text: `${pendingCount} campos pendientes en la propuesta.`,
        action: 'Ver checklist',
        onClick: () => {
          setShowChecklist(true);
          setPanelTab('checklist');
        },
      });
    }
    return recs.slice(0, 3);
  }, [
    proposal.generated,
    proposal.transcript,
    proposal.pricing,
    proposal.mode,
    proposal.status,
    proposal.createdAt,
    proposalHtml,
  ]);

  // ── Layout columns ───────────────────────────────────────────
  const builderGridCols = useMemo(() => {
    const chatCol = layout === 'full' ? null : layout === 'half' ? 'minmax(300px, 50%)' : '480px';
    const panelCol = showChecklist ? ' 380px' : '';
    if (layout === 'full') return `1fr${panelCol}`;
    return `${chatCol} 1fr${panelCol}`;
  }, [layout, showChecklist]);

  // ── Scroll chat to bottom ────────────────────────────────────
  const scrollRef = useRef(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, thinking, refining]);

  const previewStageRef = useRef(null);
  useEffect(() => {
    if (previewStageRef.current) {
      previewStageRef.current.scrollTop = 0;
      previewStageRef.current.scrollLeft = 0;
    }
  }, [proposal.summary, proposal.client.name, proposal.role, proposal.generated]);

  // ── Step utils ───────────────────────────────────────────────
  function sanitizeShort(text, maxLen = 80) {
    return String(text)
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }
  function looksLikeBigPaste(text) {
    return text.length > 120 || text.split(/\n/).length > 2;
  }
  function apiStepFor(s) {
    if (s === 'pricing') return proposal.mode === 'staff-aug' ? 'pricing_staff' : 'pricing_sprint';
    return s;
  }
  function nextStepAfter(s) {
    const idx = STEPS.indexOf(s);
    return STEPS[idx + 1] || 'ready';
  }
  function questionFor(s, ctx = {}) {
    const raw = Q[s] || '';
    return raw.replace('{client}', ctx.client || proposal.client.name || 'el cliente');
  }

  function applyParsed(s, parsed) {
    if (s === 'client_name') {
      const color = ['#0ea5e9', '#7c3aed', '#16a34a', '#dc2626', '#f59e0b', '#0891b2'][
        Math.floor(Math.random() * 6)
      ];
      updateProposal((prev) => ({
        ...prev,
        client: {
          ...prev.client,
          name: parsed.value,
          initial: parsed.value.charAt(0).toUpperCase(),
          logoColor: color,
        },
      }));
    } else if (s === 'industry') {
      updateProposal((prev) => ({ ...prev, client: { ...prev.client, industry: parsed.value } }));
    } else if (s === 'country') {
      updateProposal((prev) => ({ ...prev, client: { ...prev.client, country: parsed.value } }));
    } else if (s === 'role') {
      updateProposal({ role: parsed.value });
    } else if (s === 'duration') {
      updateProposal({ duration: parsed.value });
    } else if (s === 'start_date') {
      updateProposal((prev) => ({
        ...prev,
        pricing: { ...prev.pricing, startDate: parsed.value },
      }));
    } else if (s === 'pricing' && proposal.mode === 'staff-aug') {
      updateProposal((prev) => ({
        ...prev,
        pricing: {
          ...prev.pricing,
          currency: parsed.currency,
          monthlyMin: parsed.monthlyMin,
          monthlyMax: parsed.monthlyMax,
          iva: parsed.iva,
        },
      }));
    } else if (s === 'pricing') {
      updateProposal((prev) => {
        const merged = {
          ...prev.pricing,
          currency: parsed.currency,
          total: parsed.total,
          iva: parsed.iva,
        };
        if (parsed.total && prev.pricing.startDate)
          merged.milestones = buildSprintMilestones(parsed.total, prev.pricing.startDate, 4);
        return { ...prev, pricing: merged };
      });
    } else if (s === 'notes' && !parsed.isEmpty) {
      updateProposal({ notes: parsed.value });
    } else if (s === 'transcript' && !parsed.isEmpty) {
      updateProposal({ transcript: parsed.value });
    }
  }

  function applyScraped(scraped) {
    if (!scraped || !scraped.ok) return;
    const updates = {};
    if (scraped.roleNormalized || scraped.role)
      updates.role = scraped.roleNormalized || scraped.role;
    updateProposal((prev) => {
      const next = { ...prev, ...updates };
      const cli = { ...prev.client };
      if (scraped.industry && !cli.industry) cli.industry = scraped.industry;
      if (scraped.location && !cli.country) {
        const parts = scraped.location.split(',').map((s) => s.trim());
        cli.country = parts[parts.length - 1];
      }
      next.client = cli;
      return next;
    });
  }

  // ── Refine (AI partial edit) — REAL, no more fake fallback ──
  function mergeRefinePatch(prev, patch) {
    const next = { ...prev };
    if (patch.summary) next.summary = patch.summary;
    if (patch.contextParagraph)
      next.context = { ...next.context, paragraph: patch.contextParagraph };
    if (patch.dataPoints) next.context = { ...next.context, dataPoints: patch.dataPoints };
    if (patch.objectiveCards)
      next.cards = {
        ...next.cards,
        objective: patch.objectiveCards.map((c) => ({ ...c, icon: '▤' })),
      };
    if (patch.scopeCards)
      next.cards = { ...next.cards, scope: patch.scopeCards.map((c) => ({ ...c, icon: '✦' })) };
    if (patch.governanceCards)
      next.cards = {
        ...next.cards,
        governance: patch.governanceCards.map((c) => ({ ...c, icon: '◆' })),
      };
    if (patch.roadmap) next.roadmap = patch.roadmap;
    if (patch.risks) next.risks = patch.risks.map((r) => ({ ...r, icon: '!' }));
    if (patch.team) next.team = patch.team;
    return next;
  }

  async function handleRefine(instruction) {
    if (refining) return false;
    setRefining(true);
    setThinking(true);
    let success = false;
    try {
      if (window.NiuroAPI && window.NiuroAPI.isAvailable) {
        const result = await window.NiuroAPI.refine(proposal, instruction);
        if (result && result.patch && Object.keys(result.patch).length > 0) {
          updateProposal((prev) => mergeRefinePatch(prev, result.patch));
          pushBot(
            result.explanation ||
              'Listo, refiné el borrador según tu instrucción. Revisa el preview a la derecha.'
          );
          success = true;
        } else {
          pushBot(
            'Revisé la propuesta pero no encontré qué cambiar con esa instrucción. ¿Puedes ser más específico? Ej: "reescribe el contexto enfocado en ahorro de costos".'
          );
        }
      } else {
        pushBot(
          'El refinamiento con IA no está disponible en modo local. Abre desde cotizador-niuro.vercel.app para usar esta función.'
        );
      }
    } catch (e) {
      const msg = String(e?.message || '');
      if (/429|rate.?limit/i.test(msg)) {
        pushBot('⏱ Rate limit de Groq. Espera 60 segundos y vuelve a intentar el cambio.');
      } else {
        pushBot(
          `Error refinando: ${e.message || 'desconocido'}. Intenta de nuevo en unos segundos.`
        );
      }
    } finally {
      setRefining(false);
      setThinking(false);
    }
    return success;
  }

  // ── Checklist AI auto-fix ────────────────────────────────────
  async function handleChecklistAutoFix(itemIndex, refineInstruction) {
    if (!refineInstruction) return;
    if (checklistAutoFix[itemIndex] === 'loading') return;
    setChecklistAutoFix((prev) => ({ ...prev, [itemIndex]: 'loading' }));
    const success = await handleRefine(refineInstruction);
    setChecklistAutoFix((prev) => ({ ...prev, [itemIndex]: success ? 'done' : null }));
  }

  // ── Generate (full) ──────────────────────────────────────────
  async function handleGenerate() {
    if (generating) return;
    setGenerating(true);
    pushBot('Dale, leo la transcripción y armo el borrador completo. Esto toma unos segundos.');
    setThinking(true);

    let parsed = null;
    try {
      if (window.NiuroAPI && window.NiuroAPI.isAvailable) {
        parsed = await window.NiuroAPI.generate(proposal);
      }
    } catch (err) {
      (window.NiuroLog || console).warn('AI generation failed:', err);
      pushBot(
        `Hubo un problema con la IA: **${err.message}**. ${err.status === 500 && String(err.details || '').includes('GROQ_API_KEY') ? 'Falta configurar **GROQ_API_KEY** en Vercel (Settings → Environment Variables → Add → Production). Free key en console.groq.com.' : 'Generando con fallback de templates.'}`
      );
    }

    setThinking(false);

    if (parsed) {
      updateProposal((prev) => ({
        ...prev,
        summary: parsed.summary || prev.summary,
        context: { paragraph: parsed.contextParagraph, dataPoints: parsed.dataPoints || [] },
        cards: {
          objective: (parsed.objectiveCards || []).map((c) => ({ ...c, icon: '▤' })),
          scope: (parsed.scopeCards || []).map((c) => ({ ...c, icon: '✦' })),
          governance: (parsed.governanceCards || []).map((c) => ({ ...c, icon: '◆' })),
        },
        roadmap: parsed.roadmap || prev.roadmap,
        risks: (parsed.risks || []).map((r) => ({ ...r, icon: '!' })),
        generated: true,
      }));
      pushBot(
        'Listo. Borrador generado leyendo la transcripción. Revisa la derecha — todo lo que esté marcado como **Pendiente por confirmar** son datos que faltan en lo que me pasaste. Abre el checklist arriba a la derecha para repasar.'
      );
    } else {
      const c = proposal.client.name || 'el cliente';
      const ind = proposal.client.industry || 'su industria';
      updateProposal((prev) => ({
        ...prev,
        summary: `Entendemos que ${c} necesita ${proposal.mode === 'sprint' ? 'un resultado entregado en fechas exactas, sin pagar por horas ni perfiles mensuales' : 'sumar un perfil senior que entre rápido, se integre al negocio y se haga cargo de una pieza crítica de la operación'}. Nuestra propuesta acompaña con velocidad, validación y encaje real. El objetivo: reducir riesgo, acelerar ejecución y proteger el resultado del servicio desde el primer mes.`,
        context: {
          paragraph: `${c} opera en ${ind}. Esta propuesta nace de la conversación con el equipo del cliente para resolver una necesidad puntual con velocidad y ownership real desde Niuro.`,
          dataPoints: [
            `Industria y foco: ${ind}.`,
            `Stack y capacidades objetivo: ${proposal.role || window.PENDING_HTML}.`,
            'Retos principales: ' + window.PENDING_HTML,
            'Urgencia: arranque inmediato para no perder tracción.',
            'Stakeholders involucrados: ' + window.PENDING_HTML,
          ],
        },
        generated: true,
      }));
      pushBot(
        'Borrador generado con los datos que tengo. Si quieres que afine algún bloque, pídemelo directo.'
      );
    }
    setStep('ready');
    setGenerating(false);
  }

  // ── Step handler ─────────────────────────────────────────────
  async function handleStep(rawInput) {
    const text = rawInput.trim();
    if (!text) return;
    const currentStep = step;

    if (currentStep === 'ready') {
      pushUser(text);
      setInput('');
      handleRefine(text);
      return;
    }

    if (currentStep === 'transcript' && text.length > 120) {
      pushUser(`Transcripción recibida (${text.length.toLocaleString()} caracteres)`, 'transcript');
    } else {
      pushUser(text);
    }
    setInput('');
    setThinking(true);

    if (
      currentStep === 'role' &&
      window.NiuroAPI?.isAvailable &&
      window.NiuroAPI.looksLikeUrl(text)
    ) {
      const url = window.NiuroAPI.extractUrl(text);
      try {
        pushBotInPlace(
          'Detecté una URL de vacante. Voy a leerla y extraer el rol, stack y datos relevantes…'
        );
        const scraped = await window.NiuroAPI.scrape(url);
        if (scraped.ok) {
          applyScraped(scraped);
          setThinking(false);
          pushBot(
            `Listo. Extraje de la vacante: **${scraped.roleNormalized || scraped.role}**${scraped.stack?.length ? ' (stack: ' + scraped.stack.slice(0, 5).join(', ') + ')' : ''}${scraped.location ? ' · ' + scraped.location : ''}.\n\n${scraped.summary || ''}\n\n${questionFor('transcript')}`
          );
          setStep('transcript');
          return;
        } else {
          setThinking(false);
          pushBot(
            `No pude leer la URL (${scraped.reason || 'sin detalle'}). Pégame el rol como texto.`
          );
          return;
        }
      } catch (e) {
        setThinking(false);
        pushBot(`Falló el scrape: ${e.message}. Pégame el rol como texto.`);
        return;
      }
    }

    const useApi = window.NiuroAPI?.isAvailable;
    let parsed = null;
    let apiError = null;

    if (useApi) {
      try {
        const ctx = {
          mode: proposal.mode,
          client: proposal.client.name,
          industry: proposal.client.industry,
          country: proposal.client.country,
          role: proposal.role,
          duration: proposal.duration,
          transcript: proposal.transcript || '',
          notes: proposal.notes || '',
        };
        parsed = await window.NiuroAPI.parse(apiStepFor(currentStep), text, ctx);
      } catch (e) {
        apiError = e;
      }
    }

    if (!parsed) {
      parsed = localFallback(currentStep, text);
      if (apiError)
        (window.NiuroLog || console).warn(
          'API parse falló, usando fallback local:',
          apiError.message
        );
    }

    setThinking(false);

    if (parsed?.valid === false) {
      pushBot(
        `${parsed.reason || 'Eso no me cuadra para este paso.'} ${parsed.askAgain || 'Intenta de nuevo.'}`
      );
      return;
    }

    applyParsed(currentStep, parsed);
    const next = nextStepAfter(currentStep);
    if (next === 'ready') {
      pushBot(Q.ready);
      setStep('ready');
      return;
    }

    let bridge = '';
    if (currentStep === 'pricing' && parsed.currency) {
      if (proposal.mode === 'staff-aug' && parsed.monthlyMin) {
        bridge = `Anoté: **${parsed.currency} ${parsed.monthlyMin.toLocaleString('es-CL')}${parsed.monthlyMax ? ' a ' + parsed.monthlyMax.toLocaleString('es-CL') : ''} / mes**${parsed.iva ? ' + IVA' : ''}.\n\n`;
      } else if (parsed.total) {
        bridge = `Anoté: **total ${parsed.currency} ${parsed.total.toLocaleString('en-US')}**, dividido en 20% setup + 3 cuotas mensuales iguales.\n\n`;
      }
    } else if (currentStep === 'transcript' && parsed.isEmpty) {
      bridge = 'Sin transcripción, sin drama. Voy a apoyarme en lo que ya tengo. ';
    } else if (currentStep === 'transcript') {
      bridge =
        'Listo. Cuando generemos el borrador, voy a leer la transcripción completa para sacar contexto. ';
    }
    pushBot(bridge + questionFor(next, { client: proposal.client.name }));
    setStep(next);
  }

  function pushBotInPlace(text) {
    setMessages((prev) => [...prev, { role: 'bot', text }]);
  }

  function localFallback(s, text) {
    if (s === 'client_name') {
      if (looksLikeBigPaste(text))
        return {
          valid: false,
          reason: 'Eso parece más largo de lo esperado.',
          askAgain: '¿Cuál es solo el **nombre** del cliente?',
        };
      return { valid: true, value: sanitizeShort(text, 60) };
    }
    if (s === 'industry') return { valid: true, value: sanitizeShort(text, 60) };
    if (s === 'country')
      return { valid: true, value: sanitizeShort(text, 40).replace(/^solo\s+/i, '') };
    if (s === 'role') return { valid: true, value: sanitizeShort(text, 80) };
    if (s === 'duration') return { valid: true, value: sanitizeShort(text, 30) };
    if (s === 'start_date') {
      const m = text.match(/(\d{4})[\-\/](\d{1,2})[\-\/](\d{1,2})/);
      const iso = m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : text;
      return { valid: true, value: iso };
    }
    if (s === 'pricing' && proposal.mode === 'staff-aug') {
      const p = parseMonthlyPricing(text);
      if (!p.monthlyMin)
        return {
          valid: false,
          reason: 'No te pillé montos claros.',
          askAgain:
            'Pégame el pricing con números, ej: "CLP 4.200.000 a 4.500.000 + IVA" o "USD 6500 a 7200".',
        };
      return { valid: true, ...p };
    }
    if (s === 'pricing') {
      const p = parseSprintPricing(text);
      if (!p.total)
        return {
          valid: false,
          reason: 'No te pillé el monto total.',
          askAgain: 'Pégame el total del sprint, ej: "USD 13500 total".',
        };
      return { valid: true, ...p };
    }
    if (s === 'notes')
      return { valid: true, value: text, isEmpty: /^no\.?$/i.test(text) || text.length < 3 };
    if (s === 'transcript') {
      const isEmpty = text.length < 40 || /sin\s+transcripci/i.test(text);
      return { valid: true, value: isEmpty ? '' : text, isEmpty };
    }
    return { valid: true, value: text };
  }

  // ── Turbo generate ───────────────────────────────────────────
  async function runTurboGenerate() {
    if (turboLoading) return;
    setTurboError(null);
    if (!turboTranscript || turboTranscript.length < 80) {
      setTurboError('La transcripción es muy corta (mínimo 80 caracteres).');
      return;
    }
    setTurboLoading(true);
    try {
      const result = await window.NiuroAPI.fullGenerate({
        transcript: turboTranscript,
        notes: turboNotes,
        mode: proposal.mode,
      });
      const userUploadedLogo = !!proposal.client.logoSrc;
      if (result.client?.name && !userUploadedLogo) {
        window.NiuroAPI.clientLogo({
          name: result.client.name,
          website: result.client.website,
          country: result.client.country,
        })
          .then((logoResp) => {
            if (logoResp.ok && logoResp.logoUrl) {
              setProposal((prev) =>
                prev.client.logoSrc
                  ? prev
                  : { ...prev, client: { ...prev.client, logoSrc: logoResp.logoUrl } }
              );
            }
          })
          .catch(() => {});
      }
      setProposal((prev) => ({
        ...prev,
        client: { ...prev.client, ...(result.client || {}) },
        role: result.role || prev.role,
        duration: result.duration || prev.duration,
        pricing: { ...prev.pricing, ...(result.pricing || {}) },
        transcript: turboTranscript,
        notes: turboNotes,
        summary: result.summary,
        context: { paragraph: result.contextParagraph, dataPoints: result.dataPoints || [] },
        cards: {
          objective: (result.objectiveCards || []).map((c) => ({ ...c, icon: '▤' })),
          scope: (result.scopeCards || []).map((c) => ({ ...c, icon: '✦' })),
          governance: (result.governanceCards || []).map((c) => ({ ...c, icon: '◆' })),
        },
        roadmap: result.roadmap,
        team: result.team?.length
          ? result.team.map((t) => ({
              ...t,
              valueMain:
                t.valueMain ||
                (result.pricing?.monthlyMin ? formatTeamValue(result.pricing) : null),
              valueMainNote: t.valueMainNote || '/ mes (base referencial actual)',
              valueAlt:
                t.valueAlt ||
                (result.pricing?.monthlyMax ? formatTeamValueMax(result.pricing) : null),
              valueAltNote:
                t.valueAltNote ||
                (result.pricing?.monthlyMax ? '/ mes (para ampliar el pool de perfiles)' : null),
            }))
          : prev.team,
        risks: (result.risks || []).map((r) => ({ ...r, icon: '!' })),
        // Cláusula de incorporación directa: aplica config elegida en el modal turbo.
        absorption: {
          enabled: turboAbsorptionEnabled,
          installments: turboAbsorptionInstallments,
        },
        generated: true,
      }));
      setShowTurboModal(false);
      setStep('ready');
      setMessages([
        {
          role: 'bot',
          text: `Listo. Leí la transcripción (${turboTranscript.length.toLocaleString()} caracteres) y armé la propuesta completa para **${result.client?.name || 'el cliente'}**. Revísala en el panel de la derecha. Si quieres cambios concretos, pídemelos acá.`,
        },
      ]);
    } catch (e) {
      let msg;
      const detailStr = String(e.details || e.message || '');
      if (/413|too large|TPM|tokens per minute/i.test(detailStr)) {
        msg =
          'La transcripción es muy larga para el free tier de Groq. Recórtala a ~5,000 caracteres o espera 1 minuto.';
      } else if (/GROQ_API_KEY|api[_ ]?key/i.test(detailStr)) {
        msg = 'Falta configurar GROQ_API_KEY en Vercel. Ve a Settings → Environment Variables.';
      } else if (/rate.?limit|429/i.test(detailStr)) {
        msg = 'Hit del rate limit de Groq. Espera 1 minuto y vuelve a intentar.';
      } else {
        msg = `Error generando: ${e.message || 'desconocido'}`;
      }
      setTurboError(msg);
    } finally {
      setTurboLoading(false);
    }
  }

  // ── Export handlers ──────────────────────────────────────────
  function safeFilename(ext) {
    const safeName = (proposal.client.name || 'cliente').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    return `propuesta-${proposal.mode === 'sprint' ? 'sprint' : 'staff-aug'}-${safeName}.${ext}`;
  }

  const logoInputRef = useRef(null);
  const turboLogoInputRef = useRef(null);

  function handleLogoUpload(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast('El archivo debe ser una imagen (PNG, JPG, SVG, WebP).', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast('La imagen es muy grande. Máximo 2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      updateProposal((prev) => ({ ...prev, client: { ...prev.client, logoSrc: e.target.result } }));
    };
    reader.readAsDataURL(file);
  }
  function handleLogoDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    const file = e.dataTransfer.files[0];
    if (file) handleLogoUpload(file);
  }
  function clearLogo() {
    updateProposal((prev) => ({ ...prev, client: { ...prev.client, logoSrc: null } }));
  }

  function handleDownload() {
    const html = window.NiuroTemplates.renderDocumentStandalone(proposal, proposalCss || '');
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeFilename('html');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleDownloadPDF() {
    const html = window.NiuroTemplates.renderDocumentStandalone(proposal, proposalCss || '');
    const titleizedName = (proposal.client.name || 'Cliente').replace(
      /[^a-z0-9 áéíóúñÁÉÍÓÚÑ]+/gi,
      ''
    );
    const docTitle = `Propuesta ${proposal.mode === 'sprint' ? 'Sprint' : 'Staff Augmentation'} · ${titleizedName} · Niuro`;
    const fitScript = `<script>
(function(){
  var MAX_USABLE_PX = 1010;
  function fitPages(){
    var pages = document.querySelectorAll('.page');
    pages.forEach(function(page, idx){
      page.style.overflow = 'hidden';
      page.style.maxHeight = MAX_USABLE_PX + 'px';
      page.style.zoom = '';
      var natural = page.scrollHeight;
      if(natural > MAX_USABLE_PX){ page.style.zoom = (MAX_USABLE_PX / natural).toFixed(4); }
      if(idx === pages.length - 1){ page.style.pageBreakAfter = 'avoid'; page.style.breakAfter = 'avoid'; }
    });
  }
  function start(){
    fitPages();
    setTimeout(function(){ fitPages(); setTimeout(function(){ window.print(); }, 200); }, 100);
  }
  window.addEventListener('load', function(){
    if(document.fonts && document.fonts.ready){ document.fonts.ready.then(start); }
    else { setTimeout(start, 300); }
  });
  window.addEventListener('afterprint', function(){ setTimeout(function(){ window.close(); }, 300); });
})();
<\/script>`;
    const enhanced = html.replace(
      '<title>',
      `<title>${docTitle.replace(/</g, '&lt;')}</title><meta name="filename" content="${safeFilename('pdf')}">${fitScript}<title style="display:none">`
    );
    const w = window.open('', '_blank');
    if (!w) {
      toast('Tu navegador bloqueó la ventana emergente. Permítela y vuelve a intentar.', 'error');
      return;
    }
    w.document.write(enhanced);
    w.document.close();
  }

  // ── Progress ─────────────────────────────────────────────────
  const progressSteps = STEPS.filter((s) => s !== 'ready');
  const currentIdx = step === 'ready' ? progressSteps.length : progressSteps.indexOf(step);

  const quickReplies = useMemo(() => {
    if (step === 'industry' && proposal.mode === 'staff-aug')
      return ['Fintech', 'Retail & Data', 'SaaS B2B', 'HealthTech'];
    if (step === 'country') return ['Chile', 'México', 'Colombia'];
    if (step === 'transcript') return ['Sin transcripción'];
    if (step === 'notes') return ['No, vamos a generar'];
    return null;
  }, [step, proposal.mode]);

  const checklist = useMemo(() => window.NiuroTemplates.generateChecklist(proposal), [proposal]);
  const [checked, setChecked] = useState({});
  const doneCount = Object.values(checked).filter(Boolean).length;

  // ── Textarea auto-resize ──────────────────────────────────────
  const textareaRef = useRef(null);
  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 150) + 'px';
  }, [input]);

  // ── Status display ───────────────────────────────────────────
  const statusColor = STATUS_COLORS[proposal.status] || 'gray';
  const statusLabel = STATUS_LABELS[proposal.status] || 'Borrador';
  const statusSuffix =
    proposal.status === 'sent' && proposal.sentAt
      ? ` · ${relativeDate(proposal.sentAt)}`
      : proposal.status === 'signed' && proposal.signedAt
        ? ` · ${relativeDate(proposal.signedAt)}`
        : '';

  // ── RENDER ───────────────────────────────────────────────────
  return (
    <>
      <div className="topbar">
        <button
          className="icon-btn"
          onClick={() => {
            onSave && onSave(proposal);
            setRoute({ name: 'dashboard' });
          }}
          title="Volver"
        >
          <Ico.ArrowLeft />
        </button>
        <div className="topbar-title-wrap">
          <div className="crumb">
            propuesta · {proposal.mode === 'sprint' ? 'project sprint' : 'staff augmentation'}
          </div>
          <h1>
            {editingTitle ? (
              <input
                ref={titleInputRef}
                className="title-inline-input"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={saveTitleEdit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveTitleEdit();
                  if (e.key === 'Escape') setEditingTitle(false);
                }}
              />
            ) : (
              <span className="title-editable" onClick={startEditTitle} title="Click para editar">
                {proposal.client.name || 'Nueva propuesta'}
              </span>
            )}

            {/* Status dropdown pill */}
            <div className="status-pill-wrap" ref={statusDropdownRef}>
              <button
                className={`topbar-status-btn status-${statusColor}`}
                onClick={() => setShowStatusDropdown((s) => !s)}
                title="Cambiar status"
              >
                <span className="dot"></span>
                {statusLabel}
                {statusSuffix}
                <span className="status-chevron">▾</span>
              </button>
              {showStatusDropdown && (
                <div className="status-dropdown">
                  {Object.entries(STATUS_LABELS)
                    .filter(([k]) => k !== 'archived')
                    .map(([k, v]) => (
                      <button
                        key={k}
                        className={`status-option status-opt-${STATUS_COLORS[k]} ${proposal.status === k ? 'active' : ''}`}
                        onClick={() => handleStatusChange(k)}
                      >
                        <span className="dot"></span>
                        {v}
                      </button>
                    ))}
                </div>
              )}
            </div>

            <span
              className={`topbar-save ${saveStatus}`}
              title={lastSavedAt ? `Última vez: ${lastSavedAt.toLocaleTimeString('es')}` : ''}
            >
              {saveStatus === 'saving' && (
                <>
                  <span className="save-dot saving"></span>Guardando…
                </>
              )}
              {saveStatus === 'saved' && (
                <>
                  <span className="save-dot ok"></span>Guardado · {savedAgoLabel()}
                </>
              )}
              {saveStatus === 'error' && (
                <>
                  <span className="save-dot err"></span>Error al guardar
                </>
              )}
              {saveStatus === 'idle' && (
                <>
                  <span className="save-dot idle"></span>Sin cambios
                </>
              )}
            </span>
          </h1>
        </div>

        <div className="topbar-actions">
          <button className={`btn btn-ghost`} onClick={() => setShowChecklist((s) => !s)}>
            <Ico.CheckList /> Checklist{' '}
            <span className="checklist-badge">{checklist.length - doneCount}</span>
          </button>

          {/* Version history */}
          <div className="version-wrap" ref={versionsRef}>
            <button
              className="btn btn-ghost"
              onClick={() => setShowSaveVersion(true)}
              title="Guardar versión"
            >
              <Ico.Plus /> Versión
            </button>
            <button
              className="btn btn-ghost icon-only"
              onClick={() => setShowVersions((v) => !v)}
              title="Historial de versiones"
            >
              🕐
            </button>
            {showVersions && (
              <VersionHistory
                proposalId={proposal.id}
                onRestore={handleRestoreVersion}
                onClose={() => setShowVersions(false)}
              />
            )}
          </div>

          {/* Duplicate */}
          <button className="btn btn-ghost" onClick={handleDuplicate} title="Duplicar propuesta">
            <Ico.Plus /> Duplicar
          </button>

          {proposal.generated && (
            <button className="btn btn-ghost" onClick={() => handleGenerate()}>
              <Ico.Refresh /> Regenerar
            </button>
          )}
          {!proposal.generated && step === 'ready' && (
            <button className="btn btn-navy" onClick={handleGenerate} disabled={generating}>
              <Ico.Sparkles /> {generating ? 'Generando…' : 'Generar borrador'}
            </button>
          )}
          <button
            className="btn btn-ghost"
            onClick={handleDownload}
            title="Descargar HTML standalone"
          >
            <Ico.Download /> HTML
          </button>
          <button
            className="btn btn-primary"
            onClick={handleDownloadPDF}
            title="Imprimir / guardar como PDF"
          >
            <Ico.FileText /> Descargar PDF
          </button>
        </div>
      </div>

      <div className="builder" style={{ gridTemplateColumns: builderGridCols }}>
        {/* ====================== CHAT (hidden in full layout) ====================== */}
        {layout !== 'full' && (
          <div className="chat-pane">
            <div className="chat-header">
              <ModePill mode={proposal.mode} />
              <div className="client-name">
                <strong>{proposal.client.name || 'Recopilando datos…'}</strong>
                {proposal.client.industry && ` · ${proposal.client.industry}`}
              </div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => handleLogoUpload(e.target.files[0])}
              />
              {proposal.client.logoSrc ? (
                <div
                  className="client-logo-chip"
                  title="Click para reemplazar"
                  onClick={() => logoInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.add('drag');
                  }}
                  onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
                  onDrop={handleLogoDrop}
                >
                  <img src={proposal.client.logoSrc} alt="Logo cliente" />
                  <button
                    className="remove-logo"
                    onClick={(e) => {
                      e.stopPropagation();
                      clearLogo();
                    }}
                    title="Quitar logo"
                  >
                    ×
                  </button>
                </div>
              ) : (
                <button
                  className="upload-logo-btn"
                  onClick={() => logoInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.currentTarget.classList.add('drag');
                  }}
                  onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
                  onDrop={handleLogoDrop}
                  title="Subir logo del cliente"
                >
                  <Ico.Plus /> Logo
                </button>
              )}
              {/* Pricing badge — click abre editor */}
              {(proposal.pricing?.monthlyMin || proposal.pricing?.total) && (
                <button
                  className="pricing-badge-btn"
                  onClick={() => setShowPricingEditor(true)}
                  title="Editar pricing"
                >
                  {proposal.mode === 'staff-aug'
                    ? `${proposal.pricing.currency} ${(proposal.pricing.monthlyMin || 0).toLocaleString('es-CL')}${proposal.pricing.monthlyMax ? '–' + proposal.pricing.monthlyMax.toLocaleString('es-CL') : ''}`
                    : `${proposal.pricing.currency} ${(proposal.pricing.total || 0).toLocaleString('en-US')} total`}
                  <span className="pricing-edit-icon">✎</span>
                </button>
              )}
            </div>

            <div className="chat-progress-wrap">
              <div className="chat-progress-label">
                <span>Recopilando datos</span>
                <span className="stage">
                  {step === 'ready'
                    ? 'Listo para generar'
                    : `Paso ${Math.min(currentIdx + 1, progressSteps.length)} de ${progressSteps.length}`}
                </span>
              </div>
              <div className="chat-progress">
                {progressSteps.map((s, i) => (
                  <div
                    key={s}
                    className={`step ${i < currentIdx ? 'done' : i === currentIdx ? 'active' : ''}`}
                  ></div>
                ))}
              </div>
            </div>

            {/* Turbo CTA — available always when API is connected */}
            {window.NiuroAPI?.isAvailable && (
              <div className="turbo-cta-wrap">
                <button
                  className="turbo-cta"
                  onClick={() => {
                    setTurboNotes(isExisting ? proposal.notes || '' : '');
                    setShowTurboModal(true);
                  }}
                >
                  <span className="turbo-cta-icon">
                    <Ico.Sparkles />
                  </span>
                  <span className="turbo-cta-content">
                    <span className="turbo-cta-title">
                      {isExisting
                        ? 'Regenerar desde nueva transcripción'
                        : 'Modo turbo · pegar transcripción'}
                    </span>
                    <span className="turbo-cta-sub">
                      {isExisting
                        ? 'Actualiza la propuesta con nueva información'
                        : 'Arma toda la propuesta de una vez'}
                    </span>
                  </span>
                  <span className="turbo-cta-arrow">
                    <Ico.ArrowRight />
                  </span>
                </button>
              </div>
            )}

            {/* AI Recommendations */}
            {recommendations.length > 0 && (
              <div className="recommendations-panel">
                <div className="rec-header">💡 Sugerencias</div>
                {recommendations.map((rec) => (
                  <div key={rec.id} className="rec-item">
                    <span className="rec-icon">{rec.icon}</span>
                    <span className="rec-text">{rec.text}</span>
                    <button className="rec-action" onClick={rec.onClick}>
                      {rec.action} →
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="chat-scroll" ref={scrollRef}>
              {messages.map((m, i) => (
                <div key={i} className={`msg ${m.role}`}>
                  <div className="av"></div>
                  <div
                    className={`msg-bubble ${m.kind === 'transcript' ? 'transcript-pill' : ''}`}
                    dangerouslySetInnerHTML={{ __html: sanitizeInline(renderInline(m.text)) }}
                  />
                </div>
              ))}
              {(thinking || refining) && (
                <div className="msg bot">
                  <div className="av"></div>
                  <div className="thinking">
                    <span className="dot"></span>
                    <span className="dot"></span>
                    <span className="dot"></span>
                  </div>
                </div>
              )}
            </div>

            <div className="chat-input">
              {/* Smart refinement chips (post-generation) */}
              {refinementChips && (
                <div className="chip-suggestions">
                  {refinementChips.map((chip) => (
                    <button key={chip} onClick={() => handleStep(chip)}>
                      {chip}
                    </button>
                  ))}
                  {!proposal.pricing?.monthlyMin && !proposal.pricing?.total && (
                    <button onClick={() => setShowPricingEditor(true)}>✎ Editar pricing</button>
                  )}
                </div>
              )}
              {quickReplies && (
                <div className="chip-suggestions">
                  {quickReplies.map((qr) => (
                    <button key={qr} onClick={() => handleStep(qr)}>
                      {qr}
                    </button>
                  ))}
                </div>
              )}
              {step === 'ready' && !proposal.generated && (
                <div className="chip-suggestions">
                  <button onClick={handleGenerate}>
                    <Ico.Sparkles /> Sí, genera el borrador
                  </button>
                </div>
              )}
              <div className="chat-input-row">
                <textarea
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleStep(input);
                    }
                  }}
                  placeholder={
                    step === 'transcript'
                      ? 'Pega la transcripción acá (Shift+Enter para nueva línea)…'
                      : step === 'ready'
                        ? proposal.generated
                          ? 'Pide un cambio: "reescribe el contexto enfocado en data"…'
                          : 'Escribe "sí" o pídele cambios al cotizador…'
                        : 'Escribe tu respuesta… (Enter para enviar)'
                  }
                  rows={step === 'transcript' ? 3 : 1}
                  style={{ resize: 'none', overflow: 'hidden' }}
                  disabled={refining}
                />
                <button
                  className="send-btn"
                  onClick={() => handleStep(input)}
                  disabled={!input.trim() || refining}
                >
                  {refining ? (
                    <span className="spinner" style={{ width: 16, height: 16 }}></span>
                  ) : (
                    <Ico.Send />
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ====================== PREVIEW ====================== */}
        <div className="preview-pane">
          <div className="preview-toolbar">
            <div className="tabs">
              <button
                className={view === 'preview' ? 'active' : ''}
                onClick={() => setView('preview')}
              >
                Vista previa
              </button>
              <button
                className={view === 'source' ? 'active' : ''}
                onClick={() => setView('source')}
              >
                Código HTML
              </button>
            </div>
            <span className="preview-page-badge">
              {pageCount} página{pageCount !== 1 ? 's' : ''} · A4
            </span>
            <span className="status">
              <span className="dot"></span>Live · sync con chat
            </span>
            <div className="grow"></div>

            {/* Layout toggles */}
            <div className="layout-toggles">
              <button
                className={`layout-btn ${layout === 'split' ? 'active' : ''}`}
                onClick={() => setLayout('split')}
                title="Chat + Preview"
              >
                ⊢
              </button>
              <button
                className={`layout-btn ${layout === 'half' ? 'active' : ''}`}
                onClick={() => setLayout('half')}
                title="50/50"
              >
                ⊣⊢
              </button>
              <button
                className={`layout-btn ${layout === 'full' ? 'active' : ''}`}
                onClick={() => setLayout((l) => (l === 'full' ? 'split' : 'full'))}
                title="Preview pantalla completa (⌘⇧P)"
              >
                □
              </button>
            </div>

            <div className="zoom-group">
              <button onClick={() => setZoom((z) => Math.max(0.4, z - 0.1))} title="Zoom out">
                <Ico.ZoomOut />
              </button>
              <span>{Math.round(zoom * 100)}%</span>
              <button onClick={() => setZoom((z) => Math.min(1.2, z + 0.1))} title="Zoom in">
                <Ico.ZoomIn />
              </button>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                const w = window.open('', '_blank');
                w.document.write(proposalHtml);
                w.document.close();
              }}
            >
              <Ico.Open /> Abrir en pestaña
            </button>
          </div>

          {view === 'preview' ? (
            proposal.generated ? (
              <div className="preview-stage" ref={previewStageRef}>
                <div
                  className="preview-frame-wrap"
                  style={{ width: 880 * zoom, height: pageCount * 1080 * zoom }}
                >
                  <div
                    className="preview-frame"
                    style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
                  >
                    <iframe
                      srcDoc={proposalHtml}
                      title="Vista previa propuesta"
                      style={{ width: 880, height: pageCount * 1080 }}
                    />
                  </div>
                </div>
                <div className="preview-stage-footer">
                  imprime a PDF · Cmd+P en Chrome · o usa "Descargar PDF" arriba
                </div>
              </div>
            ) : (
              /* F2.9: empty state cuando la propuesta no fue generada todavía.
                 Antes mostraba la plantilla con "Pendiente por confirmar" en todos lados,
                 lo que era confuso. Ahora es explícito: hay que generar o editar a mano. */
              <div className="preview-stage" ref={previewStageRef}>
                <div
                  style={{
                    margin: 'auto',
                    maxWidth: 480,
                    padding: '48px 32px',
                    textAlign: 'center',
                    color: 'var(--niuro-warm-gray)',
                  }}
                >
                  <div style={{ marginBottom: 16, opacity: 0.6 }}>
                    <Ico.Sparkles />
                  </div>
                  <h3 style={{ margin: '0 0 8px', color: 'var(--niuro-rich-black)', fontSize: 18 }}>
                    Esta propuesta no tiene contenido todavía
                  </h3>
                  <p style={{ margin: '0 0 24px', fontSize: 14, lineHeight: 1.5 }}>
                    Pega una transcripción de reunión y la IA arma la propuesta entera en unos
                    segundos. O empezá por el chat de la izquierda paso a paso.
                  </p>
                  <button
                    className="btn btn-navy"
                    onClick={handleGenerate}
                    disabled={generating}
                    style={{ minWidth: 200 }}
                  >
                    <Ico.Sparkles /> {generating ? 'Generando…' : 'Generar borrador con IA'}
                  </button>
                  <div
                    style={{
                      marginTop: 12,
                      fontSize: 12,
                      color: 'var(--niuro-warm-gray)',
                      opacity: 0.7,
                    }}
                  >
                    También podés escribir en el chat o pegar una transcripción ahí.
                  </div>
                </div>
              </div>
            )
          ) : (
            <div
              style={{
                flex: 1,
                overflow: 'auto',
                padding: 20,
                background: 'var(--niuro-rich-black)',
              }}
            >
              <pre
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  color: '#9CDCFE',
                  lineHeight: 1.6,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {proposalHtml}
              </pre>
            </div>
          )}
        </div>

        {/* ====================== CHECKLIST / NOTES ====================== */}
        {showChecklist && (
          <div className="checklist-panel">
            <div className="checklist-header">
              <div className="panel-tabs">
                <button
                  className={panelTab === 'checklist' ? 'active' : ''}
                  onClick={() => setPanelTab('checklist')}
                >
                  Checklist
                </button>
                <button
                  className={panelTab === 'notes' ? 'active' : ''}
                  onClick={() => setPanelTab('notes')}
                >
                  Notas{' '}
                  {(proposal.internalNotes?.length || 0) > 0 && (
                    <span className="notes-count">{proposal.internalNotes.length}</span>
                  )}
                </button>
              </div>
              <button className="icon-btn" onClick={() => setShowChecklist(false)}>
                <Ico.X />
              </button>
            </div>

            {panelTab === 'checklist' && (
              <>
                <div className="checklist-summary">
                  <strong>
                    {doneCount} / {checklist.length}
                  </strong>{' '}
                  revisados · {checklist.filter((c) => c.kind === 'pending').length} pendientes
                  críticos
                </div>
                <div className="checklist-list">
                  {checklist.map((c, i) => (
                    <div
                      key={i}
                      className={`check-item ${checked[i] || checklistAutoFix[i] === 'done' ? 'done' : ''}`}
                    >
                      <div
                        className="check-box"
                        onClick={() => setChecked((s) => ({ ...s, [i]: !s[i] }))}
                      >
                        <Ico.Check />
                      </div>
                      <div className="check-text">
                        <span className={`kind ${c.kind}`}>
                          {c.kind === 'pending'
                            ? 'pendiente'
                            : c.kind === 'review'
                              ? 'revisar'
                              : 'ok'}
                        </span>
                        <span dangerouslySetInnerHTML={{ __html: sanitizeInline(c.text) }} />
                      </div>
                      {c.refineInstruction &&
                        proposal.generated &&
                        c.kind !== 'ok' &&
                        checklistAutoFix[i] !== 'done' && (
                          <button
                            className={`check-ai-btn ${checklistAutoFix[i] === 'loading' ? 'loading' : ''}`}
                            onClick={() => handleChecklistAutoFix(i, c.refineInstruction)}
                            disabled={checklistAutoFix[i] === 'loading' || refining}
                            title="Completar con IA"
                          >
                            {checklistAutoFix[i] === 'loading' ? (
                              <span className="spinner" style={{ width: 12, height: 12 }}></span>
                            ) : (
                              <Ico.Sparkles />
                            )}
                          </button>
                        )}
                    </div>
                  ))}
                </div>
              </>
            )}

            {panelTab === 'notes' && (
              <div className="notes-panel">
                <p className="notes-hint">
                  Las notas son solo internas — no aparecen en la propuesta ni en el PDF.
                </p>
                <div className="notes-chips">
                  {['Próximos pasos', '¿Quién decide?', 'Señales de compra', 'Objeciones'].map(
                    (chip) => (
                      <button
                        key={chip}
                        onClick={() =>
                          setNoteInput((prev) => (prev ? prev + '\n' + chip + ': ' : chip + ': '))
                        }
                      >
                        {chip}
                      </button>
                    )
                  )}
                </div>
                <div className="note-input-wrap">
                  <textarea
                    className="note-textarea"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Ej: Tomás confirma el jueves. Tienen budget aprobado. Bloqueo: CTO de vacaciones hasta el 20."
                    rows={3}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleAddNote();
                    }}
                  />
                  <button
                    className="btn btn-navy btn-sm"
                    onClick={handleAddNote}
                    disabled={!noteInput.trim()}
                  >
                    Agregar nota
                  </button>
                </div>
                <div className="notes-list">
                  {(proposal.internalNotes || []).length === 0 && (
                    <div className="notes-empty">
                      Sin notas aún. Agrega contexto del deal que no va en la propuesta.
                    </div>
                  )}
                  {(proposal.internalNotes || [])
                    .slice()
                    .reverse()
                    .map((note) => (
                      <div key={note.id} className="note-card">
                        <div className="note-meta">
                          <span className="note-author">{note.author}</span>
                          <span className="note-ts">{relativeDate(note.createdAt)}</span>
                          <button
                            className="note-delete"
                            onClick={() => removeNote(note.id)}
                            title="Borrar nota"
                          >
                            ×
                          </button>
                        </div>
                        <div className="note-body">{note.text}</div>
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ====================== MODALS ====================== */}

      {showTurboModal && (
        <div
          className="turbo-overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget && !turboLoading) setShowTurboModal(false);
          }}
        >
          <div className="turbo-modal">
            <button
              className="turbo-modal-close"
              onClick={() => !turboLoading && setShowTurboModal(false)}
              disabled={turboLoading}
            >
              <Ico.X />
            </button>
            <div className="turbo-modal-eyebrow">
              {isExisting ? 'Regenerar propuesta' : 'Modo turbo'}
            </div>
            <h2>
              {isExisting ? (
                <>
                  Nueva transcripción · <em>actualizar todo</em>
                </>
              ) : (
                <>
                  Pegar transcripción <em>y armar todo</em>
                </>
              )}
            </h2>
            <p className="turbo-modal-lead">
              La IA va a leer la transcripción y las notas, extraer{' '}
              <strong>cliente, industria, país, rol, pricing y stakeholders</strong>, y{' '}
              {isExisting ? 'actualizar' : 'armar'} la propuesta completa con voz Niuro.
            </p>

            <div className="turbo-field">
              <div className="turbo-field-label">
                <span>
                  Transcripción de la reunión<span className="required">*</span>
                </span>
                <span className="hint">Granola · Fireflies · Otter · cualquier texto</span>
              </div>
              <textarea
                className="turbo-textarea"
                value={turboTranscript}
                onChange={(e) => setTurboTranscript(e.target.value)}
                placeholder="Pega aquí la transcripción completa de la reunión con el cliente."
                rows={10}
                disabled={turboLoading}
                autoFocus
              />
              <div className="turbo-counter">
                <span>&nbsp;</span>
                <span
                  className={
                    turboTranscript.length === 0 ? '' : turboTranscript.length < 80 ? 'warn' : 'ok'
                  }
                >
                  {turboTranscript.length.toLocaleString()} caracteres
                  {turboTranscript.length > 0 && turboTranscript.length < 80 && ' · mínimo 80'}
                </span>
              </div>
            </div>

            <div className="turbo-field">
              <div className="turbo-field-label">
                <span>Notas, conclusiones o PRD</span>
                <span className="hint">opcional</span>
              </div>
              <textarea
                className="turbo-textarea notes"
                value={turboNotes}
                onChange={(e) => setTurboNotes(e.target.value)}
                placeholder="Resumen de la reunión, descripción de cargo, contexto adicional."
                rows={4}
                disabled={turboLoading}
              />
            </div>

            <div className="turbo-field">
              <div className="turbo-field-label">
                <span>Cláusula de incorporación directa al payroll</span>
                <span className="hint">opcional · 17% del valor anualizado</span>
              </div>
              <div className="turbo-absorption">
                <label className="turbo-absorption-toggle">
                  <input
                    type="checkbox"
                    checked={turboAbsorptionEnabled}
                    onChange={(e) => setTurboAbsorptionEnabled(e.target.checked)}
                    disabled={turboLoading}
                  />
                  <span className="turbo-absorption-label">
                    <strong>Incluir cláusula</strong>
                    <span className="turbo-absorption-sub">
                      Solo actívala si el cliente pidió la opción de quedarse con el talento. Si no
                      la pidió, dejarla fuera.
                    </span>
                  </span>
                </label>
                {turboAbsorptionEnabled && (
                  <div className="turbo-absorption-options">
                    <div className="turbo-absorption-options-label">Forma de pago:</div>
                    <div className="turbo-absorption-segmented">
                      {[
                        { value: 1, label: 'Pago único', hint: 'recomendado' },
                        { value: 3, label: '3 cuotas', hint: 'mensuales' },
                        { value: 5, label: '5 cuotas', hint: 'mensuales' },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className={`turbo-absorption-pill ${turboAbsorptionInstallments === opt.value ? 'active' : ''}`}
                          onClick={() => setTurboAbsorptionInstallments(opt.value)}
                          disabled={turboLoading}
                        >
                          <span className="turbo-absorption-pill-label">{opt.label}</span>
                          <span className="turbo-absorption-pill-hint">{opt.hint}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="turbo-field">
              <div className="turbo-field-label">
                <span>Logo del cliente</span>
                <span className="hint">opcional · si no lo subes, lo buscamos automático</span>
              </div>
              <input
                ref={turboLogoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                style={{ display: 'none' }}
                onChange={(e) => {
                  handleLogoUpload(e.target.files[0]);
                  e.target.value = '';
                }}
                disabled={turboLoading}
              />
              {proposal.client.logoSrc ? (
                <div
                  className="turbo-logo-preview"
                  onClick={() => !turboLoading && turboLogoInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!turboLoading) e.currentTarget.classList.add('drag');
                  }}
                  onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
                  onDrop={(e) => {
                    e.currentTarget.classList.remove('drag');
                    if (!turboLoading) handleLogoDrop(e);
                  }}
                >
                  <img src={proposal.client.logoSrc} alt="Logo cliente" />
                  <div className="turbo-logo-meta">
                    <span className="turbo-logo-name">Logo cargado</span>
                    <span className="turbo-logo-hint">Click o arrastra para reemplazar</span>
                  </div>
                  <button
                    type="button"
                    className="turbo-logo-remove"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!turboLoading) clearLogo();
                    }}
                    disabled={turboLoading}
                  >
                    ×
                  </button>
                </div>
              ) : (
                <div
                  className={`turbo-logo-dropzone ${turboLoading ? 'disabled' : ''}`}
                  onClick={() => !turboLoading && turboLogoInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (!turboLoading) e.currentTarget.classList.add('drag');
                  }}
                  onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
                  onDrop={(e) => {
                    e.currentTarget.classList.remove('drag');
                    if (!turboLoading) handleLogoDrop(e);
                  }}
                >
                  <span className="turbo-logo-icon">
                    <Ico.Plus />
                  </span>
                  <span className="turbo-logo-text">
                    Arrastra el logo o <strong>haz click para subirlo</strong>
                  </span>
                  <span className="turbo-logo-sub">PNG · JPG · SVG · WebP · máx 2 MB</span>
                </div>
              )}
            </div>

            {turboError && (
              <div className="turbo-error">
                <span>⚠</span>
                <span>{turboError}</span>
              </div>
            )}

            <div className="turbo-actions">
              <div className="turbo-tip">
                <kbd>Esc</kbd> cancela · <kbd>⌘</kbd>+<kbd>Enter</kbd> genera
              </div>
              <button
                className="turbo-cancel"
                onClick={() => setShowTurboModal(false)}
                disabled={turboLoading}
              >
                Cancelar
              </button>
              <button
                className={`turbo-submit ${turboLoading ? 'loading' : ''}`}
                onClick={runTurboGenerate}
                disabled={turboLoading || turboTranscript.length < 80}
              >
                {turboLoading ? <span className="spinner"></span> : <Ico.Sparkles />}
                {turboLoading
                  ? 'La IA está leyendo…'
                  : isExisting
                    ? 'Actualizar propuesta'
                    : 'Generar propuesta'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showStatusModal && (
        <StatusModal
          clientName={proposal.client.name}
          pendingStatus={pendingStatus}
          onConfirm={confirmStatusChange}
          onCancel={() => {
            setShowStatusModal(false);
            setPendingStatus(null);
          }}
        />
      )}

      {showPricingEditor && (
        <PricingEditorModal
          proposal={proposal}
          onSave={(pricingDraft) => {
            updateProposal({ pricing: pricingDraft });
            toast('Pricing actualizado.', 'ok');
          }}
          onClose={() => setShowPricingEditor(false)}
        />
      )}

      {showSaveVersion && (
        <SaveVersionModal
          proposalId={proposal.id}
          proposal={proposal}
          onClose={() => setShowSaveVersion(false)}
          onToast={toast}
        />
      )}

      <ToastContainer toasts={toasts} />
    </>
  );
}

// Render markdown-ish inline: **bold** + line breaks
function renderInline(text) {
  if (!text) return '';
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

// Sanitiza HTML antes de usarlo con dangerouslySetInnerHTML.
// Defensa contra prompt injection en transcripts AI que devuelvan eg <img onerror=...>.
// Whitelist estricta: solo tags inline + class. DOMPurify se carga en index.html.
const DOMPURIFY_CONFIG = {
  ALLOWED_TAGS: ['strong', 'b', 'em', 'i', 'span', 'br', 'p', 'a'],
  ALLOWED_ATTR: ['class', 'href', 'target', 'rel'],
  ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|tel:|#|\/)/i,
};
function sanitizeInline(html) {
  if (html == null) return '';
  if (typeof window === 'undefined' || !window.DOMPurify) return String(html);
  return window.DOMPurify.sanitize(String(html), DOMPURIFY_CONFIG);
}

window.NiuroBuilder = Builder;
