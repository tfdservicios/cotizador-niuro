/* global React */
const { useState, useEffect, useRef, useMemo, useCallback } = React;

// ============================================================
// CHAT STATE MACHINE
// step order per mode. Each step has a question and a handler
// that updates the proposal draft.
// ============================================================
const STAFF_STEPS = ['client_name', 'industry', 'country', 'role', 'transcript', 'pricing', 'notes', 'ready'];
const SPRINT_STEPS = ['client_name', 'industry', 'country', 'duration', 'start_date', 'transcript', 'pricing', 'notes', 'ready'];

function QUESTIONS(mode) {
  const greeting = "Hola. Soy el cotizador de Niuro. Voy a armar tu propuesta paso a paso, y vas viendo cómo queda en el panel de la derecha. Cuando tenga lo esencial te aviso para que generemos el borrador completo con IA.";
  const common = {
    client_name: "¿Para qué cliente es la propuesta? Solo el nombre.",
    industry: "Bacán. ¿En qué rubro / industria está {client}?",
    country: "¿En qué país opera? (Chile, México, Colombia…)",
    transcript: "Pégame la **transcripción** de la reunión con {client}. Mientras más completa, mejor sale el contexto. Si no tienes, escribe \"sin transcripción\" y seguimos.",
    notes: "¿Hay **notas adicionales**, PRD o descripción de cargo que quieras agregar? Si no, escribe \"no\" y arrancamos a generar.",
    ready: "✅ Tengo todo lo necesario. ¿Genero el borrador ahora?",
  };
  if (mode === 'staff-aug') {
    return {
      greeting,
      ...common,
      role: "¿Qué **perfil / rol** vamos a buscar para {client}? Ej: \"Senior Full Stack Developer · Django + Flutter\".",
      pricing: "Pricing del rol. Pégame: **moneda, monto mensual mínimo y máximo** (costo empresa). Ej: \"CLP 4.200.000 a 4.500.000\" o \"USD 6500 a 7200\".",
    };
  }
  return {
    greeting,
    ...common,
    duration: "¿Cuántos **meses** dura el sprint? Ej: \"3 meses\".",
    start_date: "¿Cuándo es la **fecha oficial de inicio** del sprint? Formato: AAAA-MM-DD (ej: 2026-06-15).",
    pricing: "Pricing del sprint. Pégame: **precio total + estructura de pagos**. Ej: \"USD 13500 total. 20% al inicio el 20-abr, después 3 cuotas mensuales iguales\". Si tienes fechas exactas, mejor.",
  };
}

// ============================================================
// PARSERS — turn freeform user input into structured fields
// ============================================================
function parseMonthlyPricing(text) {
  // Detect currency
  let currency = 'USD';
  if (/\bCLP\b|chilenos?|pesos? chilen/i.test(text)) currency = 'CLP';
  else if (/\bMXN\b|mexican|pesos? mexic/i.test(text)) currency = 'MXN';
  else if (/\bUSD\b|d[oó]lar/i.test(text)) currency = 'USD';

  // Find numbers (handle dot/comma thousands)
  const nums = [];
  const re = /([\d][\d.,]*)/g;
  let m;
  while ((m = re.exec(text))) {
    const raw = m[1].replace(/[\.,]/g, '');
    const n = parseInt(raw, 10);
    if (!isNaN(n) && n > 100) nums.push(n);
  }
  if (nums.length === 0) return { currency, monthlyMin: null, monthlyMax: null };
  // If CLP and looks like a single small number followed by hundreds-thousands, multiply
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

  // Find numbers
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
  // 20% setup fee + (n-1) equal monthly installments
  const setup = Math.round(total * 0.20);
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

// ============================================================
// Helpers para formatear valores del equipo
// ============================================================
function formatTeamValue(pricing) {
  if (!pricing || !pricing.monthlyMin) return null;
  const c = pricing.currency || 'CLP';
  const n = pricing.monthlyMin;
  const fmt = c === 'USD' ? '$' + n.toLocaleString('en-US') + ' USD' : c + ' ' + n.toLocaleString('es-CL');
  return fmt + (pricing.iva !== false ? ' + IVA' : '');
}
function formatTeamValueMax(pricing) {
  if (!pricing || !pricing.monthlyMax) return null;
  const c = pricing.currency || 'CLP';
  const n = pricing.monthlyMax;
  const fmt = c === 'USD' ? '$' + n.toLocaleString('en-US') + ' USD' : c + ' ' + n.toLocaleString('es-CL');
  return 'Hasta ' + fmt + (pricing.iva !== false ? ' + IVA' : '');
}

// ============================================================
// BUILDER COMPONENT
// ============================================================
function Builder({ initialProposal, setRoute, onSave, proposalCss }) {
  const { Ico, ModePill } = window.NiuroUI;
  const [proposal, setProposal] = useState(initialProposal);
  const isExisting = !!initialProposal.id;

  // Chat state
  const Q = useMemo(() => QUESTIONS(proposal.mode), [proposal.mode]);
  const STEPS = proposal.mode === 'sprint' ? SPRINT_STEPS : STAFF_STEPS;

  const [step, setStep] = useState(isExisting ? 'ready' : 'client_name');
  const [messages, setMessages] = useState(() => {
    if (isExisting) {
      return [{
        role: 'bot',
        text: `Cargué la propuesta de **${initialProposal.client.name}**. Puedes editarla aquí, o pedirme cambios específicos al borrador en el panel de la derecha.`,
      }];
    }
    return [
      { role: 'bot', text: Q.greeting },
      { role: 'bot', text: Q.client_name },
    ];
  });
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [showChecklist, setShowChecklist] = useState(false);
  const [zoom, setZoom] = useState(0.7);
  const [view, setView] = useState('preview'); // preview | source
  const [showTurboModal, setShowTurboModal] = useState(false);
  const [turboTranscript, setTurboTranscript] = useState('');
  const [turboNotes, setTurboNotes] = useState('');
  const [turboLoading, setTurboLoading] = useState(false);
  const [turboError, setTurboError] = useState(null);

  // Auto-save state ('idle' | 'saving' | 'saved' | 'error')
  const [saveStatus, setSaveStatus] = useState('idle');
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const saveTimerRef = useRef(null);
  const dirtyRef = useRef(false);
  const skipFirstSaveRef = useRef(true);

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
      // Buscar logo del cliente en internet SOLO si el user no subió uno manualmente.
      // Si ya hay logoSrc (subido vía el dropzone del modal turbo), respetarlo.
      const userUploadedLogo = !!proposal.client.logoSrc;
      if (result.client && result.client.name && !userUploadedLogo) {
        window.NiuroAPI.clientLogo({
          name: result.client.name,
          website: result.client.website,
          country: result.client.country,
        }).then(logoResp => {
          if (logoResp.ok && logoResp.logoUrl) {
            setProposal(prev => prev.client.logoSrc
              ? prev // race: si el user subió uno mientras tanto, no pisar
              : { ...prev, client: { ...prev.client, logoSrc: logoResp.logoUrl } }
            );
          }
        }).catch(() => {});
      }

      // Aplicar TODO al proposal de una vez
      setProposal(prev => ({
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
          objective: (result.objectiveCards || []).map(c => ({ ...c, icon: '▤' })),
          scope: (result.scopeCards || []).map(c => ({ ...c, icon: '✦' })),
          governance: (result.governanceCards || []).map(c => ({ ...c, icon: '◆' })),
        },
        roadmap: result.roadmap,
        team: result.team && result.team.length ? result.team.map(t => ({
          ...t,
          valueMain: t.valueMain || (result.pricing?.monthlyMin ? formatTeamValue(result.pricing) : null),
          valueMainNote: t.valueMainNote || '/ mes (base referencial actual)',
          valueAlt: t.valueAlt || (result.pricing?.monthlyMax ? formatTeamValueMax(result.pricing) : null),
          valueAltNote: t.valueAltNote || (result.pricing?.monthlyMax ? '/ mes (para ampliar el pool de perfiles)' : null),
        })) : prev.team,
        risks: (result.risks || []).map(r => ({ ...r, icon: '!' })),
        generated: true,
      }));
      setShowTurboModal(false);
      setStep('ready');
      setMessages([
        { role: 'bot', text: `Listo. Leí la transcripción (${turboTranscript.length.toLocaleString()} caracteres) y armé la propuesta completa para **${result.client?.name || 'el cliente'}**. Revísala en el panel de la derecha. Si quieres cambios concretos, pídemelos acá ("reescribe el contexto enfocado en data", "agrega un riesgo sobre presupuesto", etc.).` }
      ]);
    } catch (e) {
      let msg;
      const detailStr = String(e.details || e.message || '');
      if (/413|too large|TPM|tokens per minute/i.test(detailStr)) {
        msg = 'La transcripción es muy larga para el free tier de Groq (12k tokens/min). Recórtala a ~5,000 caracteres o espera 1 minuto y vuelve a intentar.';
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

  const scrollRef = useRef(null);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, thinking]);

  // Scroll preview iframe to top whenever the proposal content changes
  const previewStageRef = useRef(null);
  useEffect(() => {
    if (previewStageRef.current) {
      previewStageRef.current.scrollTop = 0;
      previewStageRef.current.scrollLeft = 0;
    }
  }, [proposal.summary, proposal.client.name, proposal.role, proposal.generated]);

  // ============================================================
  // Auto-save debounced (800ms tras la última edición del proposal)
  // Marca dirty en cada cambio; el timer resetea hasta que pare el typing.
  // ============================================================
  useEffect(() => {
    // El primer render no debe disparar save (es solo hydrate).
    if (skipFirstSaveRef.current) { skipFirstSaveRef.current = false; return; }
    if (!onSave) return;
    dirtyRef.current = true;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      if (!dirtyRef.current) return;
      dirtyRef.current = false;
      setSaveStatus('saving');
      try {
        const saved = await onSave(proposal);
        if (saved && saved.id && saved.id !== proposal.id) {
          // Backend asignó un id; sync local sin re-disparar save (skip refresh tick)
          skipFirstSaveRef.current = true;
          setProposal(prev => ({ ...prev, id: saved.id }));
        }
        setLastSavedAt(new Date());
        setSaveStatus('saved');
      } catch (e) {
        console.warn('[builder] auto-save error:', e);
        setSaveStatus('error');
      }
    }, 800);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [proposal, onSave]);

  // Tick para refrescar "hace Xs" en el indicador (cada 15s)
  const [, setTickRefresh] = useState(0);
  useEffect(() => {
    if (saveStatus !== 'saved') return;
    const t = setInterval(() => setTickRefresh(n => n + 1), 15000);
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

  // Keyboard shortcuts when turbo modal is open
  useEffect(() => {
    if (!showTurboModal) return;
    function onKey(e) {
      if (e.key === 'Escape' && !turboLoading) setShowTurboModal(false);
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !turboLoading && turboTranscript.length >= 80) {
        e.preventDefault();
        runTurboGenerate();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showTurboModal, turboLoading, turboTranscript]);

  // ============================================================
  // Live preview
  // ============================================================
  const proposalHtml = useMemo(() => {
    // Always inline CSS — srcdoc iframes are opaque-origin and can't resolve
    // relative stylesheet paths against the parent.
    return window.NiuroTemplates.renderDocumentStandalone(proposal, proposalCss || '');
  }, [proposal, proposalCss]);

  // ============================================================
  // Helpers
  // ============================================================
  const pushBot = (text) => setMessages(prev => [...prev, { role: 'bot', text }]);
  const pushUser = (text, kind) => setMessages(prev => [...prev, { role: 'user', text, kind }]);

  const updateProposal = useCallback((patch) => {
    setProposal(prev => {
      const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch };
      // initial / logo colour fallbacks
      if (patch.client && patch.client.name && !next.client.initial) {
        next.client = { ...next.client, initial: next.client.name.charAt(0).toUpperCase() };
      }
      return next;
    });
  }, []);

  // ============================================================
  // Step handler — runs when user submits the current step
  // ============================================================
  // Sanitize a short field — strip HTML, collapse whitespace, hard cap.
  function sanitizeShort(text, maxLen = 80) {
    return String(text)
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, maxLen);
  }
  // Detect "user pasted a whole transcript into a short-field step".
  function looksLikeBigPaste(text) {
    return text.length > 120 || text.split(/\n/).length > 2;
  }

  // ============================================================
  // Step → API step mapping (some steps have variants per mode)
  // ============================================================
  function apiStepFor(s) {
    if (s === 'pricing') return proposal.mode === 'staff-aug' ? 'pricing_staff' : 'pricing_sprint';
    return s;
  }

  // What's the next step after the current one?
  function nextStepAfter(s) {
    const idx = STEPS.indexOf(s);
    return STEPS[idx + 1] || 'ready';
  }

  // Build the bot question for a given step, with client name interpolated.
  function questionFor(s, ctx = {}) {
    const key = s === 'pricing' ? 'pricing' : s;
    const raw = Q[key] || '';
    return raw.replace('{client}', ctx.client || proposal.client.name || 'el cliente');
  }

  // Apply parsed result to the proposal object.
  function applyParsed(s, parsed) {
    if (s === 'client_name') {
      const color = ['#0ea5e9', '#7c3aed', '#16a34a', '#dc2626', '#f59e0b', '#0891b2'][Math.floor(Math.random() * 6)];
      updateProposal(prev => ({
        ...prev,
        client: { ...prev.client, name: parsed.value, initial: parsed.value.charAt(0).toUpperCase(), logoColor: color },
      }));
    } else if (s === 'industry') {
      updateProposal(prev => ({ ...prev, client: { ...prev.client, industry: parsed.value } }));
    } else if (s === 'country') {
      updateProposal(prev => ({ ...prev, client: { ...prev.client, country: parsed.value } }));
    } else if (s === 'role') {
      updateProposal({ role: parsed.value });
    } else if (s === 'duration') {
      updateProposal({ duration: parsed.value });
    } else if (s === 'start_date') {
      updateProposal(prev => ({ ...prev, pricing: { ...prev.pricing, startDate: parsed.value } }));
    } else if (s === 'pricing' && proposal.mode === 'staff-aug') {
      updateProposal(prev => ({ ...prev, pricing: { ...prev.pricing, currency: parsed.currency, monthlyMin: parsed.monthlyMin, monthlyMax: parsed.monthlyMax, iva: parsed.iva } }));
    } else if (s === 'pricing') {
      updateProposal(prev => {
        const merged = { ...prev.pricing, currency: parsed.currency, total: parsed.total, iva: parsed.iva };
        if (parsed.total && prev.pricing.startDate) {
          merged.milestones = buildSprintMilestones(parsed.total, prev.pricing.startDate, 4);
        }
        return { ...prev, pricing: merged };
      });
    } else if (s === 'notes' && !parsed.isEmpty) {
      updateProposal({ notes: parsed.value });
    } else if (s === 'transcript' && !parsed.isEmpty) {
      updateProposal({ transcript: parsed.value });
    }
  }

  // ============================================================
  // Apply scraped vacancy → auto-fill multiple fields at once
  // ============================================================
  function applyScraped(scraped) {
    if (!scraped || !scraped.ok) return;
    const updates = {};
    if (scraped.roleNormalized || scraped.role) updates.role = scraped.roleNormalized || scraped.role;
    updateProposal(prev => {
      const next = { ...prev, ...updates };
      const cli = { ...prev.client };
      if (scraped.industry && !cli.industry) cli.industry = scraped.industry;
      if (scraped.location && !cli.country) {
        // location like "Santiago, Chile" → take last segment as country
        const parts = scraped.location.split(',').map(s => s.trim());
        cli.country = parts[parts.length - 1];
      }
      next.client = cli;
      return next;
    });
  }

  // ============================================================
  // MAIN handler — IA real (con fallback graceful)
  // ============================================================
  async function handleStep(rawInput) {
    const text = rawInput.trim();
    if (!text) return;

    const currentStep = step;

    // 'ready' es free-form refinement con la IA generadora
    if (currentStep === 'ready') {
      pushUser(text);
      setInput('');
      handleRefine(text);
      return;
    }

    // Push user message (transcript: muestra pill, no el texto completo)
    if (currentStep === 'transcript' && text.length > 120) {
      pushUser(`Transcripción recibida (${text.length.toLocaleString()} caracteres)`, 'transcript');
    } else {
      pushUser(text);
    }
    setInput('');
    setThinking(true);

    // Si el step es 'role' y es URL, ir directo a /api/scrape
    if (currentStep === 'role' && window.NiuroAPI && window.NiuroAPI.isAvailable && window.NiuroAPI.looksLikeUrl(text)) {
      const url = window.NiuroAPI.extractUrl(text);
      try {
        pushBotInPlace(`Detecté una URL de vacante. Voy a leerla y extraer el rol, stack y datos relevantes…`);
        const scraped = await window.NiuroAPI.scrape(url);
        if (scraped.ok) {
          applyScraped(scraped);
          setThinking(false);
          pushBot(`Listo. Extraje de la vacante: **${scraped.roleNormalized || scraped.role}**${scraped.stack && scraped.stack.length ? ' (stack: ' + scraped.stack.slice(0, 5).join(', ') + ')' : ''}${scraped.location ? ' · ' + scraped.location : ''}.\n\n${scraped.summary || ''}\n\n${questionFor('transcript')}`);
          setStep('transcript');
          return;
        } else {
          setThinking(false);
          pushBot(`No pude leer la URL (${scraped.reason || 'sin detalle'}). Pégame el rol como texto, ej: "Senior Full Stack Developer · Django + Flutter".`);
          return;
        }
      } catch (e) {
        setThinking(false);
        pushBot(`Falló el scrape de la URL: ${e.message}. Pégame el rol como texto.`);
        return;
      }
    }

    // Resto: parser inteligente vía /api/parse o fallback local
    const useApi = window.NiuroAPI && window.NiuroAPI.isAvailable;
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
          // Mandar transcripción para que el LLM pueda buscar en ella si el user delega
          transcript: proposal.transcript || '',
          notes: proposal.notes || '',
        };
        parsed = await window.NiuroAPI.parse(apiStepFor(currentStep), text, ctx);
      } catch (e) {
        apiError = e;
      }
    }

    // Fallback local si la API no está o falló
    if (!parsed) {
      parsed = localFallback(currentStep, text);
      if (apiError) {
        console.warn('API parse falló, usando fallback local:', apiError.message);
      }
    }

    setThinking(false);

    // La IA dijo "no es válido" → no avanzar, repreguntar
    if (parsed && parsed.valid === false) {
      pushBot(`${parsed.reason || 'Eso no me cuadra para este paso.'} ${parsed.askAgain || 'Intenta de nuevo.'}`);
      return;
    }

    // Aplicar el parsed result y avanzar al siguiente step
    applyParsed(currentStep, parsed);

    // Siguiente paso + mensaje del bot
    const next = nextStepAfter(currentStep);
    if (next === 'ready') {
      pushBot(Q.ready);
      setStep('ready');
      return;
    }

    // Mensaje contextual + siguiente pregunta
    let bridge = '';
    if (currentStep === 'pricing' && parsed.currency) {
      if (proposal.mode === 'staff-aug' && parsed.monthlyMin) {
        bridge = `Anoté: **${parsed.currency} ${parsed.monthlyMin.toLocaleString('es-CL')}${parsed.monthlyMax ? ' a ' + parsed.monthlyMax.toLocaleString('es-CL') : ''} / mes**${parsed.iva ? ' + IVA' : ''}.\n\n`;
      } else if (parsed.total) {
        bridge = `Anoté: **total ${parsed.currency} ${parsed.total.toLocaleString('en-US')}**, dividido en 20% setup + 3 cuotas mensuales iguales. Lo ves al lado.\n\n`;
      }
    } else if (currentStep === 'transcript' && parsed.isEmpty) {
      bridge = 'Sin transcripción, sin drama. Voy a apoyarme en lo que ya tengo. ';
    } else if (currentStep === 'transcript') {
      bridge = `Listo. Cuando generemos el borrador, voy a leer la transcripción completa para sacar contexto, dolor, stakeholders y stack. `;
    }

    pushBot(bridge + questionFor(next, { client: proposal.client.name }));
    setStep(next);
  }

  // Reemplaza el último mensaje del bot por uno nuevo (para "estoy leyendo la URL...")
  function pushBotInPlace(text) {
    setMessages(prev => [...prev, { role: 'bot', text }]);
  }

  // Fallback local: usa los parsers viejos si la API no está
  function localFallback(s, text) {
    if (s === 'client_name') {
      if (looksLikeBigPaste(text)) return { valid: false, reason: 'Eso parece más largo de lo esperado.', askAgain: '¿Cuál es solo el **nombre** del cliente?' };
      return { valid: true, value: sanitizeShort(text, 60) };
    }
    if (s === 'industry') return { valid: true, value: sanitizeShort(text, 60) };
    if (s === 'country') return { valid: true, value: sanitizeShort(text, 40).replace(/^solo\s+/i, '') };
    if (s === 'role') return { valid: true, value: sanitizeShort(text, 80) };
    if (s === 'duration') return { valid: true, value: sanitizeShort(text, 30) };
    if (s === 'start_date') {
      const m = text.match(/(\d{4})[\-\/](\d{1,2})[\-\/](\d{1,2})/);
      const iso = m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : text;
      return { valid: true, value: iso };
    }
    if (s === 'pricing' && proposal.mode === 'staff-aug') {
      const p = parseMonthlyPricing(text);
      // Si el parser local no encontró números reales, no inventes — pide de nuevo.
      if (!p.monthlyMin) return { valid: false, reason: 'No te pillé montos claros en lo que pegaste.', askAgain: 'Pégame el pricing con números, ej: "CLP 4.200.000 a 4.500.000 + IVA" o "USD 6500 a 7200 sin IVA".' };
      return { valid: true, ...p };
    }
    if (s === 'pricing') {
      const p = parseSprintPricing(text);
      if (!p.total) return { valid: false, reason: 'No te pillé el monto total.', askAgain: 'Pégame el total del sprint con número, ej: "USD 13500 total, 20% al setup + 3 cuotas mensuales".' };
      return { valid: true, ...p };
    }
    if (s === 'notes') {
      const isEmpty = /^no\.?$/i.test(text) || text.length < 3;
      return { valid: true, value: text, isEmpty };
    }
    if (s === 'transcript') {
      const isEmpty = text.length < 40 || /sin\s+transcripci/i.test(text);
      return { valid: true, value: isEmpty ? '' : text, isEmpty };
    }
    return { valid: true, value: text };
  }

  // ============================================================
  // AI generation — uses window.claude.complete when available
  // ============================================================
  async function handleGenerate() {
    if (generating) return;
    setGenerating(true);
    pushBot("Dale, leo la transcripción y armo el borrador completo. Esto toma unos segundos.");
    setThinking(true);

    const promptObj = {
      mode: proposal.mode,
      client: proposal.client,
      role: proposal.role,
      duration: proposal.duration,
      pricing: proposal.pricing,
      transcript: proposal.transcript,
      notes: proposal.notes,
    };

    const sysPrompt = `Eres el cotizador de Niuro. Lee el contexto y genera el contenido editorial de la propuesta en JSON.

Reglas de voz Niuro (NO negociables):
- Primera persona plural: nosotros, nuestro equipo, proponemos.
- Tono founder a founder, cercano, directo.
- NUNCA uses: guion largo (—), potenciar, robusto, transformador, seamless, sinergias, crucial, llevar al siguiente nivel, adicionalmente, leverage, empower.
- Textos de cards: máximo 2 frases, máximo 35 palabras cada uno.
- Sin inventos: si falta un dato, escribe "Pendiente por confirmar".

Contexto: ${JSON.stringify(promptObj)}

Devuelve SOLO JSON válido con esta forma:
{
  "summary": "3 líneas de resumen ejecutivo para el blue-box",
  "contextParagraph": "1 párrafo de contexto del cliente",
  "dataPoints": ["bullet 1", "bullet 2", "bullet 3", "bullet 4", "bullet 5"],
  "objectiveCards": [ {"title":"…","body":"…","pill":"…"}, ... 4 cards ],
  "scopeCards": [ {"title":"…","body":"…"}, ... 6 cards ],
  "governanceCards": [ {"title":"…","body":"…","pill":"…"}, ... 4 cards ],
  "roadmap": [ {"period":"Semanas 1-2","label":"Onboarding","focus":"…","activities":["…","…","…"],"milestone":"…"}, ... 4 ],
  "risks": [ {"title":"…","body":"…"}, ... 4 ]
}`;

    let parsed = null;
    try {
      if (window.NiuroAPI && window.NiuroAPI.isAvailable) {
        parsed = await window.NiuroAPI.generate(proposal);
      } else if (window.claude && window.claude.complete) {
        const result = await window.claude.complete(sysPrompt);
        const match = result.match(/\{[\s\S]*\}/);
        if (match) parsed = JSON.parse(match[0]);
      }
    } catch (err) {
      console.warn('AI generation failed, falling back to template defaults', err);
      pushBot(`Hubo un problema con la IA: **${err.message}**. ${err.status === 500 && err.details && err.details.includes('GROQ_API_KEY') ? 'Falta configurar **GROQ_API_KEY** en Vercel (Settings → Environment Variables → Add → Production). Free key gratis en console.groq.com.' : 'Voy a generar con un fallback de templates.'}`);
    }

    setThinking(false);

    if (parsed) {
      updateProposal(prev => ({
        ...prev,
        summary: parsed.summary || prev.summary,
        context: {
          paragraph: parsed.contextParagraph,
          dataPoints: parsed.dataPoints || [],
        },
        cards: {
          objective: (parsed.objectiveCards || []).map(c => ({ ...c, icon: '▤' })),
          scope: (parsed.scopeCards || []).map(c => ({ ...c, icon: '✦' })),
          governance: (parsed.governanceCards || []).map(c => ({ ...c, icon: '◆' })),
        },
        roadmap: parsed.roadmap || prev.roadmap,
        risks: (parsed.risks || []).map(r => ({ ...r, icon: '!' })),
        generated: true,
      }));
      pushBot("Listo. Borrador generado leyendo la transcripción. Revisa la derecha — todo lo que esté marcado como **Pendiente por confirmar** son datos que faltan en lo que me pasaste. Abre el checklist arriba a la derecha para repasar.");
    } else {
      // Fallback — populate with realistic placeholder narrative that uses what we have
      const c = proposal.client.name || 'el cliente';
      const ind = proposal.client.industry || 'su industria';
      updateProposal(prev => ({
        ...prev,
        summary: `Entendemos que ${c} necesita ${proposal.mode === 'sprint' ? 'un resultado entregado en fechas exactas, sin pagar por horas ni perfiles mensuales' : 'sumar un perfil senior que entre rápido, se integre al negocio y se haga cargo de una pieza crítica de la operación'}. Nuestra propuesta acompaña con velocidad, validación y encaje real con el contexto del cliente, presentando ${proposal.mode === 'sprint' ? 'un sprint con entregables, fechas y precio cerrado' : 'una shortlist validada en 6 a 10 días y seguimiento activo durante toda la integración'}. El objetivo es claro: reducir riesgo, acelerar ejecución y proteger el resultado del servicio desde el primer mes.`,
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
      pushBot("Borrador generado con los datos que tengo. Si quieres que afine algún bloque, pídemelo directo (ej: \"vuelve a escribir el contexto enfocado en data\"). Revisa la derecha y abre el checklist para ver lo pendiente.");
    }

    setStep('ready');
    setGenerating(false);
  }

  async function handleRefine(instruction) {
    setThinking(true);
    try {
      if (window.claude && window.claude.complete) {
        const sysPrompt = `Eres el cotizador de Niuro refinando una propuesta ya generada.
Voz Niuro: founder a founder, primera persona plural, sin guion largo, sin "potenciar/robusto/transformador".
Cards: máximo 35 palabras y 2 frases.

Propuesta actual: ${JSON.stringify({
  client: proposal.client,
  summary: proposal.summary,
  context: proposal.context,
  cards: proposal.cards,
})}

Instrucción del usuario: "${instruction}"

Responde en JSON con SOLO los campos que cambiaste (puede ser cualquier subset de):
{"summary":"…","contextParagraph":"…","dataPoints":[…],"objectiveCards":[…],"scopeCards":[…],"governanceCards":[…]}
Conserva la estructura (4 cards de objetivo, 6 de scope, 4 de governance).
Después del JSON, en una línea, explica brevemente qué cambiaste (máximo 1 frase, en voz Niuro).`;
        const result = await window.claude.complete(sysPrompt);
        const match = result.match(/\{[\s\S]*\}/);
        const explainLine = result.split(/\}\s*\n?/).pop().trim();
        if (match) {
          const parsed = JSON.parse(match[0]);
          updateProposal(prev => {
            const next = { ...prev };
            if (parsed.summary) next.summary = parsed.summary;
            if (parsed.contextParagraph) next.context = { ...next.context, paragraph: parsed.contextParagraph };
            if (parsed.dataPoints) next.context = { ...next.context, dataPoints: parsed.dataPoints };
            if (parsed.objectiveCards) next.cards = { ...next.cards, objective: parsed.objectiveCards.map(c => ({ ...c, icon: '▤' })) };
            if (parsed.scopeCards) next.cards = { ...next.cards, scope: parsed.scopeCards.map(c => ({ ...c, icon: '✦' })) };
            if (parsed.governanceCards) next.cards = { ...next.cards, governance: parsed.governanceCards.map(c => ({ ...c, icon: '◆' })) };
            return next;
          });
          setThinking(false);
          pushBot(explainLine || "Listo, refiné el bloque que me pediste. Mira el preview a la derecha.");
          return;
        }
      }
    } catch (e) { /* fall through */ }
    setThinking(false);
    pushBot("Anoté el cambio que pediste. Si quieres que sea más quirúrgico, dime exactamente qué card o bloque editar y con qué tono.");
  }

  function safeFilename(ext) {
    const safeName = (proposal.client.name || 'cliente').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    return `propuesta-${proposal.mode === 'sprint' ? 'sprint' : 'staff-aug'}-${safeName}.${ext}`;
  }

  // Upload logo del cliente: convierte a base64 inline para que funcione en HTML standalone y PDF
  const logoInputRef = useRef(null);
  const turboLogoInputRef = useRef(null); // input separado para el modal turbo
  function handleLogoUpload(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('El archivo debe ser una imagen (PNG, JPG, SVG, WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('La imagen es muy grande. Máximo 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      updateProposal(prev => ({ ...prev, client: { ...prev.client, logoSrc: e.target.result } }));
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
    updateProposal(prev => ({ ...prev, client: { ...prev.client, logoSrc: null } }));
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
    // Estrategia: abrir el HTML en una ventana nueva con title bonito (que Chrome
    // usa como nombre por defecto del PDF) y disparar window.print() después de
    // que las fuentes carguen. El user elige "Guardar como PDF" en el dialog.
    //
    // CRÍTICO: antes de print, JS mide cada .page. Si el contenido natural
    // excede el área usable de A4 (~990px), aplica `zoom` adaptive para
    // encogerla proporcionalmente. Esto GARANTIZA que cada .page sea
    // exactamente una hoja A4, sin partirse en dos físicas.
    const html = window.NiuroTemplates.renderDocumentStandalone(proposal, proposalCss || '');
    const titleizedName = (proposal.client.name || 'Cliente').replace(/[^a-z0-9 áéíóúñÁÉÍÓÚÑ]+/gi, '');
    const docTitle = `Propuesta ${proposal.mode === 'sprint' ? 'Sprint' : 'Staff Augmentation'} · ${titleizedName} · Niuro`;

    const fitScript = `<script>
(function(){
  // A4 alto 297mm = 1123px @ 96dpi. Con margen de print dialog ~15mm
  // a cada lado, área real disponible ≈ 1010px. Threshold 1010px:
  // - Si contenido < 1010px: no se aplica zoom (página llena naturalmente)
  // - Si contenido > 1010px: zoom adaptive para que quepa
  var MAX_USABLE_PX = 1010;
  function fitPages(){
    var pages = document.querySelectorAll('.page');
    pages.forEach(function(page, idx){
      // Quitar restricciones residuales y limpiar zoom anterior
      page.style.overflow = 'hidden';
      page.style.maxHeight = MAX_USABLE_PX + 'px';
      page.style.zoom = '';
      var natural = page.scrollHeight;
      if(natural > MAX_USABLE_PX){
        var scale = MAX_USABLE_PX / natural;
        page.style.zoom = scale.toFixed(4);
      }
      // El ÚLTIMO .page no debe forzar page-break (evita la 6ta hoja vacía)
      if(idx === pages.length - 1){
        page.style.pageBreakAfter = 'avoid';
        page.style.breakAfter = 'avoid';
      }
    });
  }
  function start(){
    fitPages();
    // Re-medir tras un tick por si las fuentes alteraron layout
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
      alert('Tu navegador bloqueó la ventana emergente. Permítela y vuelve a intentar.');
      return;
    }
    w.document.write(enhanced);
    w.document.close();
  }

  // ============================================================
  // Progress indicator
  // ============================================================
  const progressSteps = STEPS.filter(s => s !== 'ready');
  const currentIdx = step === 'ready' ? progressSteps.length : progressSteps.indexOf(step);

  // Quick replies depending on step
  const quickReplies = useMemo(() => {
    if (step === 'industry' && proposal.mode === 'staff-aug') return ['Fintech', 'Retail & Data', 'SaaS B2B', 'HealthTech'];
    if (step === 'country') return ['Chile', 'México', 'Colombia'];
    if (step === 'transcript') return ['Sin transcripción'];
    if (step === 'notes') return ['No, vamos a generar'];
    return null;
  }, [step, proposal.mode]);

  const checklist = useMemo(() => window.NiuroTemplates.generateChecklist(proposal), [proposal]);
  const [checked, setChecked] = useState({});
  const doneCount = Object.values(checked).filter(Boolean).length;

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <>
      <div className="topbar">
        <button className="icon-btn" onClick={() => { onSave && onSave(proposal); setRoute({ name: 'dashboard' }); }} title="Volver">
          <Ico.ArrowLeft />
        </button>
        <div>
          <div className="crumb">propuesta · {proposal.mode === 'sprint' ? 'project sprint' : 'staff augmentation'}</div>
          <h1>
            {proposal.client.name || 'Nueva propuesta'}
            <span className={`topbar-status ${proposal.generated ? '' : 'draft'}`}>
              <span className="dot"></span>{proposal.generated ? 'Generada' : 'Borrador'}
            </span>
            <span className={`topbar-save ${saveStatus}`} title={lastSavedAt ? `Última vez: ${lastSavedAt.toLocaleTimeString('es')}` : ''}>
              {saveStatus === 'saving' && <><span className="save-dot saving"></span>Guardando…</>}
              {saveStatus === 'saved' && <><span className="save-dot ok"></span>Guardado · {savedAgoLabel()}</>}
              {saveStatus === 'error' && <><span className="save-dot err"></span>Error al guardar</>}
              {saveStatus === 'idle' && <><span className="save-dot idle"></span>Sin cambios</>}
            </span>
          </h1>
        </div>
        <div className="topbar-actions">
          <button className={`btn btn-ghost ${showChecklist ? '' : ''}`} onClick={() => setShowChecklist(s => !s)}>
            <Ico.CheckList /> Checklist <span style={{ background: 'var(--niuro-amber-subtle)', color: '#8A6500', fontSize: 11, padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>{checklist.length - doneCount}</span>
          </button>
          {proposal.generated && <button className="btn btn-ghost" onClick={() => handleGenerate()}><Ico.Refresh /> Regenerar</button>}
          {!proposal.generated && step === 'ready' && (
            <button className="btn btn-navy" onClick={handleGenerate} disabled={generating}>
              <Ico.Sparkles /> {generating ? 'Generando…' : 'Generar borrador'}
            </button>
          )}
          <button className="btn btn-ghost" onClick={handleDownload} title="Descargar archivo HTML standalone">
            <Ico.Download /> HTML
          </button>
          <button className="btn btn-primary" onClick={handleDownloadPDF} title="Imprimir / guardar como PDF">
            <Ico.FileText /> Descargar PDF
          </button>
        </div>
      </div>

      <div className="builder" style={{ gridTemplateColumns: showChecklist ? '480px 1fr 380px' : '480px 1fr' }}>
        {/* ====================== CHAT ====================== */}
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
              <div className="client-logo-chip" title="Click para reemplazar · arrastra otra imagen encima"
                onClick={() => logoInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag'); }}
                onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
                onDrop={handleLogoDrop}>
                <img src={proposal.client.logoSrc} alt="Logo cliente" />
                <button className="remove-logo" onClick={(e) => { e.stopPropagation(); clearLogo(); }} title="Quitar logo">×</button>
              </div>
            ) : (
              <button
                className="upload-logo-btn"
                onClick={() => logoInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag'); }}
                onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
                onDrop={handleLogoDrop}
                title="Subir logo del cliente (PNG, JPG, SVG, WebP — max 2 MB)"
              >
                <Ico.Plus /> Logo
              </button>
            )}
          </div>

          <div className="chat-progress-wrap">
            <div className="chat-progress-label">
              <span>Recopilando datos</span>
              <span className="stage">{step === 'ready' ? 'Listo para generar' : `Paso ${Math.min(currentIdx + 1, progressSteps.length)} de ${progressSteps.length}`}</span>
            </div>
            <div className="chat-progress">
              {progressSteps.map((s, i) => (
                <div key={s} className={`step ${i < currentIdx ? 'done' : i === currentIdx ? 'active' : ''}`}></div>
              ))}
            </div>
          </div>

          {!isExisting && !proposal.generated && window.NiuroAPI && window.NiuroAPI.isAvailable && (
            <div className="turbo-cta-wrap">
              <button className="turbo-cta" onClick={() => setShowTurboModal(true)}>
                <span className="turbo-cta-icon"><Ico.Sparkles /></span>
                <span className="turbo-cta-content">
                  <span className="turbo-cta-title">Modo turbo · pegar transcripción</span>
                  <span className="turbo-cta-sub">arma toda la propuesta de una vez</span>
                </span>
                <span className="turbo-cta-arrow"><Ico.ArrowRight /></span>
              </button>
            </div>
          )}

          <div className="chat-scroll" ref={scrollRef}>
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.role}`}>
                <div className="av"></div>
                <div className={`msg-bubble ${m.kind === 'transcript' ? 'transcript-pill' : ''}`}
                     dangerouslySetInnerHTML={{ __html: renderInline(m.text) }} />
              </div>
            ))}
            {thinking && (
              <div className="msg bot">
                <div className="av"></div>
                <div className="thinking"><span className="dot"></span><span className="dot"></span><span className="dot"></span></div>
              </div>
            )}
          </div>

          <div className="chat-input">
            {quickReplies && (
              <div className="chip-suggestions">
                {quickReplies.map(qr => (
                  <button key={qr} onClick={() => handleStep(qr)}>{qr}</button>
                ))}
              </div>
            )}
            {step === 'ready' && !proposal.generated && (
              <div className="chip-suggestions">
                <button onClick={handleGenerate}><Ico.Sparkles /> Sí, genera el borrador</button>
              </div>
            )}
            <div className="chat-input-row">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleStep(input);
                  }
                }}
                placeholder={
                  step === 'transcript' ? 'Pega la transcripción acá (Shift+Enter para nueva línea)…'
                  : step === 'ready' ? (proposal.generated ? 'Pide un cambio: "reescribe el contexto enfocado en data"…' : 'Escribe "sí" o pídele cambios al cotizador…')
                  : 'Escribe tu respuesta… (Enter para enviar)'
                }
                rows={step === 'transcript' ? 3 : 1}
              />
              <button className="send-btn" onClick={() => handleStep(input)} disabled={!input.trim()}>
                <Ico.Send />
              </button>
            </div>
          </div>
        </div>

        {/* ====================== PREVIEW ====================== */}
        <div className="preview-pane">
          <div className="preview-toolbar">
            <div className="tabs">
              <button className={view === 'preview' ? 'active' : ''} onClick={() => setView('preview')}>Vista previa</button>
              <button className={view === 'source' ? 'active' : ''} onClick={() => setView('source')}>Código HTML</button>
            </div>
            <span className="preview-page-badge">5 páginas · A4</span>
            <span className="status"><span className="dot"></span>Live · sync con chat</span>
            <div className="grow"></div>
            <div className="zoom-group">
              <button onClick={() => setZoom(z => Math.max(0.4, z - 0.1))} title="Zoom out"><Ico.ZoomOut /></button>
              <span>{Math.round(zoom * 100)}%</span>
              <button onClick={() => setZoom(z => Math.min(1.2, z + 0.1))} title="Zoom in"><Ico.ZoomIn /></button>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => {
              const w = window.open('', '_blank');
              w.document.write(proposalHtml);
              w.document.close();
            }}>
              <Ico.Open /> Abrir en pestaña
            </button>
          </div>

          {view === 'preview' ? (
            <div className="preview-stage" ref={previewStageRef}>
              <div
                className="preview-frame-wrap"
                style={{ width: 880 * zoom, height: 5 * 1080 * zoom }}
              >
                <div
                  className="preview-frame"
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
                >
                <iframe
                  srcDoc={proposalHtml}
                  title="Vista previa propuesta"
                  style={{ width: 880, height: 5 * 1080 }}
                />
                </div>
              </div>
              <div className="preview-stage-footer">
                imprime a PDF · Cmd+P en Chrome
              </div>
            </div>
          ) : (
            <div style={{ flex: 1, overflow: 'auto', padding: 20, background: 'var(--niuro-rich-black)' }}>
              <pre style={{ margin: 0, fontFamily: 'var(--font-mono)', fontSize: 11, color: '#9CDCFE', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {proposalHtml}
              </pre>
            </div>
          )}
        </div>

        {/* ====================== CHECKLIST ====================== */}
        {showChecklist && (
          <div className="checklist-panel">
            <div className="checklist-header">
              <h3>Checklist de revisión</h3>
              <button className="icon-btn" onClick={() => setShowChecklist(false)}><Ico.X /></button>
            </div>
            <div className="checklist-summary">
              <strong>{doneCount} / {checklist.length}</strong> revisados · {checklist.filter(c => c.kind === 'pending').length} pendientes críticos
            </div>
            <div className="checklist-list">
              {checklist.map((c, i) => (
                <div key={i} className={`check-item ${checked[i] ? 'done' : ''}`} onClick={() => setChecked(s => ({ ...s, [i]: !s[i] }))}>
                  <div className="check-box"><Ico.Check /></div>
                  <div className="check-text">
                    <span className={`kind ${c.kind}`}>
                      {c.kind === 'pending' ? 'pendiente' : c.kind === 'review' ? 'revisar' : 'ok'}
                    </span>
                    <span dangerouslySetInnerHTML={{ __html: c.text }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {showTurboModal && (
        <div
          className="turbo-overlay"
          onClick={(e) => { if (e.target === e.currentTarget && !turboLoading) setShowTurboModal(false); }}
        >
          <div className="turbo-modal">
            <button
              className="turbo-modal-close"
              onClick={() => !turboLoading && setShowTurboModal(false)}
              disabled={turboLoading}
              aria-label="Cerrar"
            ><Ico.X /></button>

            <div className="turbo-modal-eyebrow">Modo turbo</div>
            <h2>Pegar transcripción <em>y armar todo</em></h2>
            <p className="turbo-modal-lead">
              La IA va a leer la transcripción y las notas, extraer <strong>cliente, industria, país, rol, pricing y stakeholders</strong>, y armar la propuesta completa con voz Niuro. Pega lo que tengas, sin importar el largo. Tarda 10–30 segundos.
            </p>

            <div className="turbo-field">
              <div className="turbo-field-label">
                <span>Transcripción de la reunión<span className="required">*</span></span>
                <span className="hint">Granola · Fireflies · Otter · cualquier texto</span>
              </div>
              <textarea
                className="turbo-textarea"
                value={turboTranscript}
                onChange={(e) => setTurboTranscript(e.target.value)}
                placeholder="Pega aquí la transcripción completa de la reunión con el cliente. Solo el texto, no necesitas formato."
                rows={10}
                disabled={turboLoading}
                autoFocus
              />
              <div className="turbo-counter">
                <span>&nbsp;</span>
                <span className={turboTranscript.length === 0 ? '' : turboTranscript.length < 80 ? 'warn' : 'ok'}>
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
                placeholder="Resumen de la reunión, descripción de cargo, contexto adicional, próximos pasos. Lo que ayude a la IA a contextualizar."
                rows={4}
                disabled={turboLoading}
              />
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
                onChange={(e) => { handleLogoUpload(e.target.files[0]); e.target.value = ''; }}
                disabled={turboLoading}
              />
              {proposal.client.logoSrc ? (
                <div
                  className="turbo-logo-preview"
                  onClick={() => !turboLoading && turboLogoInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); if (!turboLoading) e.currentTarget.classList.add('drag'); }}
                  onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
                  onDrop={(e) => { e.currentTarget.classList.remove('drag'); if (!turboLoading) handleLogoDrop(e); }}
                  title="Click o arrastra otra imagen para reemplazar"
                >
                  <img src={proposal.client.logoSrc} alt="Logo cliente" />
                  <div className="turbo-logo-meta">
                    <span className="turbo-logo-name">Logo cargado</span>
                    <span className="turbo-logo-hint">Click o arrastra otra imagen para reemplazar</span>
                  </div>
                  <button
                    type="button"
                    className="turbo-logo-remove"
                    onClick={(e) => { e.stopPropagation(); if (!turboLoading) clearLogo(); }}
                    disabled={turboLoading}
                    title="Quitar logo"
                  >×</button>
                </div>
              ) : (
                <div
                  className={`turbo-logo-dropzone ${turboLoading ? 'disabled' : ''}`}
                  onClick={() => !turboLoading && turboLogoInputRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); if (!turboLoading) e.currentTarget.classList.add('drag'); }}
                  onDragLeave={(e) => e.currentTarget.classList.remove('drag')}
                  onDrop={(e) => { e.currentTarget.classList.remove('drag'); if (!turboLoading) handleLogoDrop(e); }}
                >
                  <span className="turbo-logo-icon"><Ico.Plus /></span>
                  <span className="turbo-logo-text">
                    Arrastra el logo o <strong>haz click para subirlo</strong>
                  </span>
                  <span className="turbo-logo-sub">PNG · JPG · SVG · WebP · máx 2 MB</span>
                </div>
              )}
            </div>

            {turboError && (
              <div style={{
                marginTop: 16,
                padding: '12px 14px',
                background: 'var(--niuro-red, #fee2e2)',
                background: 'rgba(220, 38, 38, 0.08)',
                border: '1px solid rgba(220, 38, 38, 0.3)',
                borderRadius: 10,
                color: '#8C1D14',
                fontSize: 12.5,
                lineHeight: 1.55,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
              }}>
                <span style={{ fontSize: 16, lineHeight: 1, marginTop: 1 }}>⚠</span>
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
              >Cancelar</button>
              <button
                className={`turbo-submit ${turboLoading ? 'loading' : ''}`}
                onClick={runTurboGenerate}
                disabled={turboLoading || turboTranscript.length < 80}
              >
                {turboLoading ? <span className="spinner"></span> : <Ico.Sparkles />}
                {turboLoading ? 'La IA está leyendo…' : 'Generar propuesta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// Render markdown-ish inline: **bold** + line breaks
function renderInline(text) {
  if (!text) return '';
  let out = String(text)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
  return out;
}

window.NiuroBuilder = Builder;
