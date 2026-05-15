/* ============================================================
   Proposal HTML generators (Staff Aug + Project Sprint)
   These output a full HTML document string to be loaded into the
   preview iframe via srcdoc and to be downloaded as-is.
   Markup matches the existing Genspark proposals 1:1.
   ============================================================ */

(function () {
  const P = '<span class="pending">Pendiente por confirmar</span>';
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const orP = (v) => (v && String(v).trim() ? esc(v) : P);
  const orPLine = (v) => (v && String(v).trim() ? v : P);

  function logoBlockClient(client) {
    if (client && client.logoSrc) {
      return `<img src="${esc(client.logoSrc)}" alt="${esc(client.name || 'Cliente')}" class="logo-client" style="height: 50px; object-fit: contain;">`;
    }
    return `<div class="logo-client"><div class="placeholder">${esc((client && client.name) || 'Logo cliente')}</div></div>`;
  }

  function logoBlockNiuro() {
    // Real Niuro lockup — navy mark + wordmark + gold dot.
    return `<svg class="logo-niuro" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 180" preserveAspectRatio="xMidYMid meet">
      <g transform="translate(10, 30) scale(0.24)">
        <path fill="#050F41" d="M 172.50 408.59 L 133.50 385.45 L 133.00 366.58 L 132.50 347.70 L 112.24 335.16 L 91.98 322.61 L 92.24 276.58 L 92.50 230.54 L 112.50 219.51 L 132.50 208.48 L 133.00 187.01 L 133.50 165.53 L 172.47 142.41 L 211.44 119.29 L 224.47 125.50 C 231.64 128.92 239.60 132.75 242.17 134.02 L 246.84 136.32 L 264.51 127.79 L 282.17 119.26 L 303.34 131.78 C 314.98 138.67 332.60 149.10 342.50 154.96 L 360.50 165.61 L 360.78 187.05 L 361.07 208.50 L 381.28 219.63 L 401.50 230.76 L 401.75 276.63 L 401.99 322.50 L 381.75 335.05 L 361.50 347.59 L 361.00 366.44 L 360.50 385.29 L 322.00 408.12 C 300.83 420.67 282.87 430.96 282.11 430.97 C 281.35 430.99 273.10 427.06 263.78 422.25 L 246.84 413.50 L 229.17 422.62 L 211.50 431.74 L 172.50 408.59 Z M 236.76 346.38 L 237.02 294.69 L 226.45 295.34 C 214.91 296.05 211.68 295.21 208.78 290.79 C 201.82 280.16 211.49 267.39 223.37 271.53 C 225.64 272.32 229.64 272.98 232.25 272.99 L 237.00 273.00 L 237.00 212.47 L 237.00 151.95 L 224.89 145.98 C 218.22 142.71 212.49 140.18 212.14 140.37 C 204.86 144.30 152.28 175.73 151.75 176.47 C 151.34 177.03 151.12 185.07 151.25 194.32 L 151.50 211.14 L 156.00 213.49 C 158.48 214.79 162.47 216.37 164.87 217.00 C 174.99 219.66 178.29 230.87 171.08 238.08 C 166.09 243.06 158.64 243.18 153.43 238.35 C 151.89 236.92 147.54 233.77 143.78 231.36 L 136.93 226.97 L 123.72 234.25 L 110.50 241.53 L 110.22 257.26 L 109.95 273.00 L 114.72 272.99 C 117.35 272.98 121.36 272.32 123.63 271.53 C 130.89 269.00 138.78 273.28 140.66 280.76 C 141.68 284.83 138.98 291.11 135.09 293.73 C 131.88 295.89 131.06 295.98 120.80 295.36 L 109.92 294.69 L 110.21 303.54 L 110.50 312.39 L 122.00 319.67 C 128.32 323.68 134.26 327.22 135.20 327.53 C 136.98 328.13 147.94 321.81 153.77 316.83 C 158.10 313.12 161.49 312.38 166.40 314.09 C 171.06 315.72 175.00 320.79 175.00 325.18 C 175.00 332.52 170.56 337.39 162.50 338.90 C 160.05 339.36 156.45 340.94 154.52 342.42 L 151.00 345.12 L 151.25 358.81 L 151.50 372.50 L 181.50 390.39 C 198.00 400.23 212.00 408.05 212.61 407.78 C 213.22 407.51 218.98 404.30 225.42 400.65 L 237.13 394.01 L 236.76 346.38 Z M 257.00 273.00 C 257.40 272.99 261.40 272.32 263.87 271.50 C 270.83 269.16 277.71 272.36 280.34 279.16 C 283.30 286.78 277.93 295.20 269.74 295.94 C 267.69 296.12 262.74 295.81 258.74 295.25 L 251.46 294.22 L 251.20 320.36 L 250.94 346.50 L 251.97 332.34 C 253.20 315.49 254.91 309.10 260.74 299.59 L 264.97 292.69 L 261.49 292.30 C 258.99 292.02 257.36 291.06 255.74 288.93 C 253.42 285.85 252.50 280.59 253.74 277.32 C 254.36 275.68 255.61 273.81 256.50 273.18 C 256.83 272.94 256.85 273.00 257.00 273.00 Z M 282.13 394.27 L 287.50 391.50 C 290.45 389.97 297.39 386.13 302.92 382.96 L 312.97 377.21 L 312.93 360.66 L 312.90 344.11 L 308.41 342.05 C 305.94 340.92 302.20 339.42 300.10 338.71 C 290.49 335.49 288.78 322.97 297.21 317.13 C 302.32 313.58 308.51 314.62 312.48 319.71 C 314.69 322.54 322.04 326.97 327.71 328.81 C 329.93 329.53 332.45 328.40 343.05 322.12 L 355.50 314.75 L 355.77 304.22 C 355.93 298.43 355.85 293.41 355.59 293.07 C 355.34 292.73 351.10 293.10 346.18 293.89 C 332.49 296.08 326.00 292.43 326.01 282.62 C 326.02 274.91 333.18 269.06 340.21 271.05 C 342.30 271.64 346.46 272.31 349.46 272.52 L 354.92 272.92 L 354.93 257.40 L 354.95 241.88 L 343.40 234.97 C 337.05 231.16 331.41 228.20 330.86 228.36 C 322.42 230.91 309.85 240.42 308.79 244.94 C 308.07 248.00 301.78 251.16 297.74 250.45 C 290.79 249.22 286.50 240.49 290.06 234.62 C 291.86 231.65 296.27 229.39 301.06 229.05 L 304.50 228.81 L 305.05 217.78 L 305.59 206.74 L 308.59 205.39 C 310.24 204.65 312.62 203.97 313.88 203.88 L 316.18 203.71 L 312.84 200.83 C 308.95 197.48 305.71 192.05 304.34 186.74 L 303.35 182.83 L 285.42 173.32 C 275.56 168.09 266.79 163.97 265.93 164.16 C 264.94 164.38 263.32 167.93 261.59 173.71 L 258.79 182.91 L 274.18 191.07 L 289.57 199.23 L 291.43 196.59 C 293.97 192.95 297.93 191.40 301.61 192.55 C 309.59 195.04 311.92 205.45 305.89 211.48 C 301.61 215.75 296.10 215.66 291.40 211.23 C 290.13 210.03 286.04 207.42 282.31 205.43 L 275.54 201.82 L 263.27 208.55 L 251.00 215.28 L 251.00 240.64 L 251.00 266.00 L 258.69 269.39 L 266.39 272.78 L 268.05 270.43 C 270.07 267.55 272.14 266.30 275.50 265.99 C 282.78 265.30 287.95 270.34 287.42 277.46 C 286.99 283.32 285.36 285.84 280.39 288.36 L 276.79 290.19 L 281.10 291.05 C 285.79 291.99 290.66 296.33 291.66 300.43 C 292.79 305.07 290.30 311.91 286.91 313.21 C 286.04 313.54 286.07 313.69 287.30 314.55 C 290.31 316.64 292.18 319.92 292.30 323.18 C 292.46 327.94 290.71 330.43 285.61 332.61 C 282.21 334.07 281.18 334.94 281.07 336.39 C 280.99 337.40 280.65 339.79 280.32 341.70 L 279.72 345.17 L 280.04 369.59 L 280.36 394.01 L 282.13 394.27 Z"></path>
      </g>
      <text x="200" y="120" font-family="Host Grotesk, Inter, system-ui, sans-serif" font-weight="800" font-size="110" fill="#050F41" letter-spacing="-4">niuro</text>
      <circle cx="555" cy="120" r="10" fill="#FFD166"></circle>
    </svg>`;
  }

  function badge(icon, text) {
    // text often arrives already-escaped from upstream esc() calls; render as-is to avoid double escape.
    return `<div class="badge"><span class="ico">${icon}</span> ${text}</div>`;
  }

  // ============================================================
  // SVG icons (Lucide-inspired strokes, 18px). Mapeados por uso
  // semántico para que cada card tenga el ícono correcto.
  // ============================================================
  const SVG_ATTRS = 'width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    // Objective cards
    target:       `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
    sparkles:     `<svg ${SVG_ATTRS}><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"/></svg>`,
    gauge:        `<svg ${SVG_ATTRS}><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>`,
    users:        `<svg ${SVG_ATTRS}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    // Scope (30/60/90)
    plug:         `<svg ${SVG_ATTRS}><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z"/></svg>`,
    search:       `<svg ${SVG_ATTRS}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    rocket:       `<svg ${SVG_ATTRS}><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>`,
    cog:          `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    shieldCheck:  `<svg ${SVG_ATTRS}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>`,
    trendingUp:   `<svg ${SVG_ATTRS}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
    // Governance
    userCog:      `<svg ${SVG_ATTRS}><circle cx="9" cy="7" r="4"/><path d="M16 22h6"/><circle cx="19" cy="11" r="3"/><path d="M19 8v1"/><path d="M19 13v1"/><path d="m15.6 9.4.9.5"/><path d="m21.5 12.1.9.5"/><path d="m15.6 12.6.9-.5"/><path d="m21.5 9.9.9-.5"/><path d="M5 22v-2a4 4 0 0 1 4-4h3"/></svg>`,
    refresh:      `<svg ${SVG_ATTRS}><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/></svg>`,
    chart:        `<svg ${SVG_ATTRS}><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`,
    key:          `<svg ${SVG_ATTRS}><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
    // Risks (todos coral, distintos shapes para no ser monótono)
    alertTri:     `<svg ${SVG_ATTRS}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    network:      `<svg ${SVG_ATTRS}><rect x="9" y="2" width="6" height="6"/><rect x="16" y="16" width="6" height="6"/><rect x="2" y="16" width="6" height="6"/><path d="M5 16v-4h14v4"/><path d="M12 12V8"/></svg>`,
    clock:        `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    messages:     `<svg ${SVG_ATTRS}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    // Absorption
    fileSign:     `<svg ${SVG_ATTRS}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M10.42 12.61a2.1 2.1 0 1 1 2.97 2.97L7.95 21 4 22l.99-3.95z"/></svg>`,
    // Section headers (bigger contrast, gold sobre navy)
    layers:       `<svg ${SVG_ATTRS}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
    briefcase:    `<svg ${SVG_ATTRS}><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
    timeline:     `<svg ${SVG_ATTRS}><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/><circle cx="6" cy="6" r="1.5" fill="currentColor"/><circle cx="11" cy="12" r="1.5" fill="currentColor"/><circle cx="17" cy="18" r="1.5" fill="currentColor"/></svg>`,
    teamGroup:    `<svg ${SVG_ATTRS}><circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/></svg>`,
    fileContract: `<svg ${SVG_ATTRS}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></svg>`,
  };
  const SECTION_ICONS = {
    objective: ICONS.target,
    scope:     ICONS.layers,
    govern:    ICONS.briefcase,
    roadmap:   ICONS.timeline,
    team:      ICONS.teamGroup,
    risks:     ICONS.alertTri,
    terms:     ICONS.fileContract,
  };
  // Catálogos por sección (orden importa: matchea el orden del array de cards)
  const ICON_SETS = {
    objective:  ['target', 'sparkles', 'gauge', 'users'],
    scope:      ['plug', 'search', 'rocket', 'cog', 'shieldCheck', 'trendingUp'],
    governance: ['userCog', 'refresh', 'chart', 'key'],
    risks:      ['alertTri', 'network', 'clock', 'messages'],
  };
  function iconFor(section, idx) {
    const set = ICON_SETS[section] || [];
    return ICONS[set[idx % set.length]] || ICONS.target;
  }

  function fmtCLP(n) { return 'CLP ' + Number(n).toLocaleString('es-CL'); }
  function fmtUSD(n) { return '$' + Number(n).toLocaleString('en-US') + ' USD'; }
  function fmtAmount(n, currency) {
    if (currency === 'USD') return fmtUSD(n);
    if (currency === 'CLP') return fmtCLP(n);
    if (currency === 'MXN') return 'MXN ' + Number(n).toLocaleString('es-MX');
    return (currency || '') + ' ' + Number(n).toLocaleString();
  }

  // ============================================================
  // STAFF AUGMENTATION
  // ============================================================
  function renderStaffAug(p) {
    const client = p.client || {};
    const clientName = esc(client.name) || P;
    const date = esc(p.date) || P;
    const role = esc(p.role) || P;
    const country = esc(client.country) || P;
    const industry = esc(client.industry) || P;

    const summary = orPLine(p.summary);
    const contextParagraph = orPLine(p.context && p.context.paragraph);
    const dataPoints = (p.context && p.context.dataPoints && p.context.dataPoints.length)
      ? p.context.dataPoints
      : [
        'Industria y foco: ' + P,
        'Stack y capacidades objetivo: ' + P,
        'Retos principales: ' + P,
        'Urgencia: ' + P,
        'Stakeholders involucrados: ' + P,
      ];

    const badges = (p.badges && p.badges.length) ? p.badges : [
      { icon: '◈', text: industry !== P ? industry : 'Industria pendiente' },
      { icon: '+', text: 'Staff Augmentation' },
      { icon: '<>', text: role !== P ? role : 'Rol pendiente' },
      { icon: '•', text: country !== P ? country : 'País pendiente' },
      { icon: '◷', text: 'Full-time dedicado' },
      { icon: 'ϟ', text: 'Shortlist 6–10 días' },
    ];

    const pricing = p.pricing || {};
    const currency = pricing.currency || 'CLP';
    const monthlyMin = pricing.monthlyMin;
    const monthlyMax = pricing.monthlyMax;
    // Detectar si es rango real (max distinto a min) o precio único.
    // SIEMPRE añadir "+ IVA" al final (default Niuro, no condicionado a pricing.iva).
    const isRange = monthlyMax && monthlyMax !== monthlyMin && monthlyMax > monthlyMin;
    let highlightInvest = P;
    let pricingDisplay = P;
    if (monthlyMin) {
      const min = fmtAmount(monthlyMin, currency);
      const range = isRange ? ' a ' + fmtAmount(monthlyMax, currency) : '';
      highlightInvest = `Inversión ${isRange ? 'estimada' : 'mensual'}: ${min}${range} / mes + IVA`;
      pricingDisplay = `${min}${range} + IVA`;
    }

    const objectiveCards = (p.cards && p.cards.objective && p.cards.objective.length === 4) ? p.cards.objective : [
      { icon: '▤', title: `Rol crítico para ${clientName !== P ? clientName : 'el negocio'}`, body: 'Buscamos un perfil que entienda el dolor real de negocio y que su trabajo impacte directamente la calidad y velocidad de la operación. ' + P, pill: 'Business Critical' },
      { icon: '✦', title: 'Seniority con visión de IA aplicada', body: 'Priorizamos candidatos con base sólida en el stack solicitado, pero con criterio para incorporar IA en procesos clave donde tenga sentido de negocio.', pill: 'AI Readiness' },
      { icon: '↗', title: 'Velocidad sin sacrificar validación', body: 'Activamos un proceso que combina matching asistido por IA, filtro humano, evaluación de soft skills y validación técnica para shortlistar perfiles en 6 a 10 días.', pill: 'Speed' },
      { icon: '◍', title: 'Integración real con el equipo', body: 'Diseñamos el servicio para que el perfil opere como parte del equipo, alineado con stakeholders clave y con la dinámica de trabajo del cliente.', pill: 'Integration' },
    ];

    const scopeCards = (p.cards && p.cards.scope && p.cards.scope.length === 6) ? p.cards.scope : [
      { icon: '⌁', title: 'Onboarding de negocio y accesos (30 días)', body: 'Alineamos contexto de negocio, stakeholders, herramientas, repositorios y expectativas para que el perfil entre con claridad operativa desde el día uno.' },
      { icon: '⌕', title: 'Discovery técnico y priorización (30 días)', body: 'Revisamos arquitectura, deuda técnica y backlog inmediato, identificando quick wins y definiendo un plan realista de ejecución.' },
      { icon: '✳', title: 'Primeras entregas y validación (60 días)', body: 'Ejecutamos los entregables priorizados con foco en estabilidad y mantenibilidad, incorporando automatización donde tenga sentido.' },
      { icon: '⌘', title: 'Optimización del core técnico (60 días)', body: 'Trabajo directo sobre los componentes críticos del stack, con foco en performance, calidad de código y trazabilidad.' },
      { icon: '◫', title: 'Estabilización operativa y buenas prácticas (90 días)', body: 'Consolidamos rituales, criterios de calidad y documentación mínima para reducir dependencia táctica y dar previsibilidad al delivery.' },
      { icon: '↗', title: 'Visibilidad para decisiones de negocio (90 días)', body: 'Dejamos capacidad instalada, claridad sobre el roadmap y una base técnica más fuerte para decidir nuevas contrataciones y prioridades.' },
    ];

    const govCards = (p.cards && p.cards.governance && p.cards.governance.length === 4) ? p.cards.governance : [
      { icon: '⌖', title: 'Integración al equipo', body: 'El perfil opera como parte del equipo, con interacción directa con los stakeholders clave del cliente.', pill: 'Internal' },
      { icon: '◴', title: 'Cadencia operativa', body: 'Búsqueda con shortlist en 6 a 10 días y seguimiento semanal de integración, prioridades y performance para no perder tracción tras la contratación.', pill: 'Agile' },
      { icon: '◔', title: 'Gobernanza y reporting', body: 'Visibilidad ejecutiva sobre avance, riesgos y bloqueos. El cliente toma decisiones rápido, con información clara y sin perder control del servicio.', pill: 'Governance' },
      { icon: '◆', title: 'Ownership del servicio', body: 'No nos limitamos a presentar candidatos. Acompañamos la relación, hacemos seguimiento técnico y de encaje, y actuamos rápido si vemos señales de desalineación.', pill: 'Ownership' },
    ];

    const roadmap = (p.roadmap && p.roadmap.length === 4) ? p.roadmap : [
      { period: 'Semanas 1-2', label: 'Onboarding', focus: 'Contexto, accesos y criterios de trabajo', activities: ['Alineación con stakeholders clave y objetivos del rol.', 'Accesos a herramientas, repositorios, flujos y documentación.', 'Confirmación del esquema operativo esperado.'], milestone: 'Base operativa alineada' },
      { period: 'Semanas 3-4', label: 'Discovery', focus: 'Diagnóstico técnico y priorización', activities: ['Revisión de arquitectura y backlog relevante.', 'Identificación de quick wins en el stack.', 'Definición de plan 30 / 60 / 90 con foco en impacto real.'], milestone: 'Diagnóstico entregado' },
      { period: 'Semanas 5-8', label: 'Ejecución', focus: 'Implementación y optimización', activities: ['Desarrollo sobre componentes críticos del stack.', 'Primeras iniciativas de automatización.', 'Seguimiento ejecutivo de riesgos y velocidad.'], milestone: 'Primer impacto visible' },
      { period: 'Semanas 9-12', label: 'Stabilization', focus: 'Consolidación y siguiente etapa', activities: ['Documentación mínima, rituales y criterios sostenibles.', 'Revisión del desempeño del perfil.', 'Definición del roadmap del siguiente trimestre.'], milestone: 'Operación estabilizada' },
    ];

    const team = (p.team && p.team.length) ? p.team : [{
      role: role !== P ? role : 'Senior Engineer',
      stack: P,
      modality: 'Full-time dedicado · ' + (country !== P ? country : P),
      responsibilities: [
        'Hacerse cargo end-to-end del rol crítico definido con el cliente.',
        'Desarrollar y mantener funcionalidades sobre componentes clave del stack.',
        'Alinear ejecución con stakeholders y elevar el estándar técnico del equipo.',
      ],
      valueMain: monthlyMin ? fmtAmount(monthlyMin, currency) + ' + IVA' : P,
      valueMainNote: isRange ? '/ mes (base referencial)' : '/ mes',
      valueAlt: isRange ? 'Hasta ' + fmtAmount(monthlyMax, currency) + ' + IVA' : null,
      valueAltNote: isRange ? '/ mes (para ampliar el pool de perfiles)' : null,
    }];

    // Si el LLM mandó team con valueMain hardcoded, sobrescribir con la lógica isRange
    if (p.team && p.team.length && monthlyMin) {
      team[0] = {
        ...team[0],
        valueMain: fmtAmount(monthlyMin, currency) + ' + IVA',
        valueMainNote: isRange ? '/ mes (base referencial)' : '/ mes',
        valueAlt: isRange ? 'Hasta ' + fmtAmount(monthlyMax, currency) + ' + IVA' : null,
        valueAltNote: isRange ? '/ mes (para ampliar el pool de perfiles)' : null,
      };
    }

    const risks = (p.risks && p.risks.length === 4) ? p.risks : [
      { icon: '✎', title: 'Alcance poco definido', body: 'Mitigación: alineamos prioridades desde el inicio, traducimos el dolor de negocio en foco operativo y hacemos seguimiento continuo para que el perfil no se absorba por urgencias desconectadas del objetivo.' },
      { icon: '⤢', title: 'Dependencias internas del cliente', body: 'Mitigación: trabajamos con visibilidad sobre stakeholders, bloqueos y decisiones pendientes para que la persona asignada tenga contexto, capacidad de avanzar y ownership real.' },
      { icon: '◴', title: 'Onboarding lento por accesos', body: 'Mitigación: activamos un checklist de inicio y empujamos la coordinación de accesos, herramientas y documentación desde la primera semana.' },
      { icon: '❞', title: 'Alineación cultural y comunicación', body: 'Mitigación: filtramos capacidad de comunicación, seniority y encaje con un entorno donde el rol debe convivir con negocio, producto y operación.' },
    ];

    // Absorption clause computation
    let absorptionExample = '';
    if (monthlyMin) {
      const annualized = monthlyMin * 12;
      const comp = Math.round(annualized * 0.17);
      const perInstallment3 = Math.round(comp / 3);
      absorptionExample = `
        <div style="margin-top: 10px">
          <div style="font-size: 10px; font-weight: 700; margin-bottom: 5px; color: #111827;">Ejemplo aplicado (base referencial ${fmtAmount(monthlyMin, currency)} / mes):</div>
          <ul>
            <li>Tarifa mensual referencial: ${fmtAmount(monthlyMin, currency)}</li>
            <li>Valor anualizado del contrato: ${fmtAmount(annualized, currency)}</li>
            <li>Compensación por absorción: <strong>${fmtAmount(comp, currency)}</strong></li>
            <li>En 3 cuotas: <strong>${fmtAmount(perInstallment3, currency)} / mes</strong></li>
          </ul>
        </div>`;
    }

    return `
    <div class="page">
      <div class="header">
        ${logoBlockClient(client)}
        ${logoBlockNiuro()}
      </div>
      <div class="doc-title">
        <div class="eyebrow">Propuesta comercial · Staff Augmentation · ${date}</div>
        <h1>${role !== P ? role + '<br><em>para ' + clientName + '</em>' : 'Una propuesta hecha <em>para ' + clientName + '</em>'}</h1>
        <div class="sub">${industry !== P ? industry + ' · ' : ''}${country !== P ? country : ''}</div>
      </div>
      <div class="blue-box">
        <div class="blue-box-header">
          <span>Staff Augmentation</span>
          <span>${date}</span>
        </div>
        <div class="summary-text">${summary}</div>
        <div class="context-box">
          <div class="context-box-title"><span>ⓘ</span> Contexto del Cliente</div>
          <p>${contextParagraph}</p>
          <div class="data-title">Datos clave:</div>
          <ul>${dataPoints.map(d => `<li>${d}</li>`).join('')}</ul>
        </div>
        <div class="badges">${badges.map(b => badge(b.icon, b.text)).join('')}</div>
        <div class="highlight-text">${highlightInvest}</div>
      </div>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.objective}</div>
        1. Objetivo y enfoque del servicio
      </div>
      <div class="grid-2">
        ${objectiveCards.map((c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('objective', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
            ${c.pill ? `<span class="tag-pill">${c.pill}</span>` : ''}
          </div>
        `).join('')}
      </div>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.scope}</div>
        2. Alcance del servicio (30 / 60 / 90 días)
      </div>
      <div class="grid-2">
        ${scopeCards.map((c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('scope', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
          </div>
        `).join('')}
      </div>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.govern}</div>
        3. Forma de trabajo, gobernanza y reporting
      </div>
      <div class="grid-2">
        ${govCards.map((c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('governance', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
            ${c.pill ? `<span class="tag-pill">${c.pill}</span>` : ''}
          </div>
        `).join('')}
      </div>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.roadmap}</div>
        Roadmap de Ejecución (Plan 30 / 60 / 90 días)
      </div>
      <table>
        <thead>
          <tr><th style="width:15%">Tramo</th><th style="width:20%">Enfoque</th><th style="width:45%">Actividades clave</th><th style="width:20%">Hitos</th></tr>
        </thead>
        <tbody>
          ${roadmap.map(r => `
            <tr>
              <td><div class="bold">${r.period}</div><div class="text-xs text-muted">${r.label}</div></td>
              <td>${r.focus}</td>
              <td><ul>${r.activities.map(a => `<li>${a}</li>`).join('')}</ul></td>
              <td><div class="tag-pill">${r.milestone}</div></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.team}</div>
        Equipo propuesto
      </div>
      <table>
        <thead><tr><th style="width:30%">Rol</th><th style="width:50%">Responsabilidades</th><th style="width:20%">Valor mensual</th></tr></thead>
        <tbody>
          ${team.map(t => `
            <tr>
              <td>
                <div class="bold">${t.role}</div>
                <div class="text-xs text-muted mt-1">${t.stack}</div>
                <div class="text-xs text-muted mt-1">${t.modality || ''}</div>
                <span class="tag-pill mt-1">Rol crítico</span>
              </td>
              <td><ul>${t.responsibilities.map(r => `<li>${r}</li>`).join('')}</ul></td>
              <td>
                <div class="bold" style="color:#4f46e5;font-size:13px">${t.valueMain}</div>
                <div class="text-xs text-muted">${t.valueMainNote || ''}</div>
                ${t.valueAlt ? `<div style="margin:6px 0;border-top:1px solid #e5e7eb"></div><div class="bold" style="color:#4f46e5;font-size:13px">${t.valueAlt}</div><div class="text-xs text-muted">${t.valueAltNote || ''}</div>` : ''}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="pricing-box">
        <div>
          <div class="pricing-text" style="color:#4f46e5;font-size:12px;margin-bottom:4px">Inversión mensual</div>
          <div style="font-size:10px;color:#6b7280">Modalidad mensual renovable · Facturación vía Niuro Chile</div>
        </div>
        <div class="pricing-price" style="color:#4f46e5">
          <div>${pricingDisplay}</div>
          <div style="font-size:10px;color:#6b7280;font-weight:600">/ mes</div>
        </div>
      </div>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.risks}</div>
        Riesgos y mitigación
      </div>
      <div class="grid-2">
        ${risks.map((r, i) => `
          <div class="card special-risk">
            <div class="card-header">
              <div class="card-icon">${iconFor('risks', i)}</div>
              <h3>${r.title}</h3>
            </div>
            <p>${r.body}</p>
          </div>
        `).join('')}
      </div>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.terms}</div>
        Condiciones comerciales
      </div>
      <table>
        <thead><tr><th style="width:20%">Tópico</th><th style="width:45%">Detalle</th><th style="width:15%">Inicio</th><th style="width:20%">Notas</th></tr></thead>
        <tbody>
          <tr>
            <td><div class="bold">Duración sugerida</div><div class="text-xs text-muted">12 meses renovables</div></td>
            <td><ul><li>Contratación inicial de 12 meses por la criticidad del rol.</li><li>La continuidad puede extenderse según performance y necesidad del negocio.</li></ul></td>
            <td><strong>Inmediato</strong></td><td>Recomendación comercial</td>
          </tr>
          <tr>
            <td><div class="bold">Modalidad</div><div class="text-xs text-muted">Full-time dedicado</div></td>
            <td><ul><li>Dedicación mensual renovable bajo estructura de staff augmentation.</li><li>Esquema final de presencialidad: ${P}.</li></ul></td>
            <td><strong>Semana 1</strong></td><td>A validar con cliente</td>
          </tr>
          <tr>
            <td><div class="bold">Onboarding</div><div class="text-xs text-muted">Primeros días</div></td>
            <td><ul><li>Contexto de negocio, accesos, repositorios y alineación con stakeholders.</li><li>Definición de prioridades y forma de trabajo desde el arranque.</li></ul></td>
            <td><strong>Semana 1</strong></td><td>Depende de accesos</td>
          </tr>
          <tr>
            <td><div class="bold">Facturación</div><div class="text-xs text-muted">Mensual</div></td>
            <td><ul><li>Facturación vía Niuro Chile o Niuro México según corresponda.</li><li>Valor mensual según perfil finalmente seleccionado.</li></ul></td>
            <td><strong>Fin de mes</strong></td><td>Contrato corporativo</td>
          </tr>
        </tbody>
      </table>

      <div class="special-card">
        <div class="card-header">
          <div class="card-icon">${ICONS.fileSign}</div>
          <h3>Cláusula de absorción del perfil</h3>
        </div>
        <p>
          En caso de que el Cliente desee incorporar directamente a su payroll al profesional provisto por Niuro antes de cumplir <strong>12 meses de servicio</strong>, deberá notificarnos con al menos 30 días de antelación y abonar una compensación equivalente al <strong>17% del valor total anualizado del contrato de servicios</strong> vigente para ese perfil.
        </p>
        <p>
          Esta compensación podrá pagarse en <strong>3 a 5 cuotas mensuales iguales</strong>, según lo que acuerden las partes. Si la absorción ocurre después de los 12 meses de servicio, no aplicará fee adicional por incorporación directa.
        </p>
        ${absorptionExample}
      </div>

      <div class="disclaimer">
        <p>Esta propuesta está sujeta a dependencias del cliente, incluyendo entrega oportuna de accesos, definición del esquema operativo esperado, feedback ágil y disponibilidad de los stakeholders clave para entrevistas, onboarding y seguimiento. Cualquier alcance fuera del servicio de staff augmentation —incluyendo perfiles adicionales, cambios sustantivos de alcance o requerimientos no contemplados en esta propuesta— se cotizará por separado.</p>
      </div>
    </div>`;
  }

  // ============================================================
  // PROJECT SPRINT
  // ============================================================
  function renderSprint(p) {
    const client = p.client || {};
    const clientName = esc(client.name) || P;
    const date = esc(p.date) || P;
    const country = esc(client.country) || P;
    const industry = esc(client.industry) || P;
    const duration = esc(p.duration) || P;

    const summary = orPLine(p.summary);
    const contextParagraph = orPLine(p.context && p.context.paragraph);
    const dataPoints = (p.context && p.context.dataPoints && p.context.dataPoints.length)
      ? p.context.dataPoints
      : [
        'Empresa: ' + P,
        'Contacto: ' + P,
        'Stack técnico: ' + P,
        'Alcance: ' + P,
      ];

    const pricing = p.pricing || {};
    const currency = pricing.currency || 'USD';
    const total = pricing.total;
    const startDate = pricing.startDate ? window.formatDateES(pricing.startDate) : P;
    const milestones = pricing.milestones && pricing.milestones.length
      ? pricing.milestones
      : [
        { date: null, amount: null, note: 'Setup fee · 20%' },
        { date: null, amount: null, note: 'Cuota 1' },
        { date: null, amount: null, note: 'Cuota 2' },
        { date: null, amount: null, note: 'Cuota final · entrega' },
      ];

    const highlightInvest = total
      ? `Inversión total: ${fmtAmount(total, currency)} + IVA. ${(p.deliverablesShort || 'Entregables del sprint incluidos')}. Precio cerrado, sin sorpresas.`
      : P;
    const pricingDisplay = total ? fmtAmount(total, currency) + ' + IVA' : P;

    const badges = (p.badges && p.badges.length) ? p.badges : [
      { icon: '✚', text: industry !== P ? industry : 'Industria pendiente' },
      { icon: 'ϟ', text: 'Project Sprint' },
      { icon: '<>', text: 'Full Stack' },
      { icon: '◧', text: 'B2C + B2B' },
      { icon: '◯', text: country !== P ? country : 'País pendiente' },
      { icon: '◴', text: duration !== P ? duration : 'Duración pendiente' },
    ];

    const objectiveCards = (p.cards && p.cards.objective && p.cards.objective.length === 4) ? p.cards.objective : [
      { icon: '▣', title: 'Entregables Definidos', body: 'No pagas por hora ni por perfil mensual; pagas por un proyecto cerrado con entregables y fechas exactas. Hitos claros, precio fijo y total claridad desde el día uno.', pill: 'Fixed Price' },
      { icon: '◫', title: 'Prioridad técnica del proyecto', body: 'Convertimos el dolor más importante del cliente en la prioridad de ejecución del sprint, con foco en lo que realmente mueve la aguja. ' + P, pill: 'Priority' },
      { icon: '✳', title: 'Diferenciador del sprint', body: 'El equipo está listo para lo que hace distinto a este proyecto, ya sea integraciones con IA existente, modelos de datos sensibles o restricciones regulatorias. ' + P, pill: 'Quality' },
      { icon: '◍', title: 'Equipo Dedicado al Sprint', body: 'Asignamos un equipo dedicado al proyecto. Si el alcance crece, el sprint simplemente se extiende. Al finalizar, puedes transicionar a Staff Augmentation sin fricción.', pill: 'Sprint Team' },
    ];

    const scopeCards = (p.cards && p.cards.scope && p.cards.scope.length === 6) ? p.cards.scope : [
      { icon: '→', title: 'Setup & Arquitectura (semanas 1-2)', body: 'Setup de repositorios, CI/CD y ambientes. Definición de arquitectura, modelo de datos y plan de integración.' },
      { icon: '▤', title: 'Core Backend (30 días)', body: 'API principal, auth, RBAC y modelo de datos cifrado. Motor de decisión por reglas y logs de trazabilidad.' },
      { icon: '⌘', title: 'Frontend + Integraciones (60 días)', body: 'UI responsive con flujos principales, pagos, agendamiento y notificaciones. Integraciones externas conectadas.' },
      { icon: '◧', title: 'Módulo específico del cliente (75 días)', body: 'Capa diferenciadora del proyecto. ' + P },
      { icon: '✦', title: 'Funcionalidad diferenciadora (90 días)', body: 'Lo que hace único este sprint: interfaz no-code, sandbox de pruebas o equivalente según contexto.' },
      { icon: '◷', title: 'Deploy + Estabilización (90 días)', body: 'Optimización de infraestructura, auditoría de seguridad y deploy final a producción con documentación entregada.' },
    ];

    const govCards = (p.cards && p.cards.governance && p.cards.governance.length === 4) ? p.cards.governance : [
      { icon: '⌖', title: 'Integración al equipo', body: 'Canales compartidos y KAM dedicado (Tomás) para alinear avance técnico con objetivos de negocio.', pill: 'Collaboration' },
      { icon: '☑', title: 'Cadencia semanal', body: 'Check-ins semanales con entregables tangibles, revisión de bloqueos y validación estratégica en lenguaje claro.', pill: 'Management' },
      { icon: '⌥', title: 'Developer senior de apoyo', body: 'Implementador respaldado por Tech Lead para arquitectura, calidad de código e integraciones complejas.', pill: 'Code Quality' },
      { icon: '◆', title: 'Ownership técnico', body: 'Niuro asume responsabilidad end-to-end: producto entregado funcionando, documentado y listo para escalar.', pill: 'Responsibility' },
    ];

    const roadmap = (p.roadmap && p.roadmap.length === 4) ? p.roadmap : [
      { period: 'Semanas 1-2', label: 'Onboarding', focus: 'Setup & Arquitectura', activities: ['Setup AWS, repositorios, CI/CD, ambientes.', 'Definición de arquitectura y modelo de datos.', 'Pruebas de integración tempranas con servicios externos.'], milestone: 'Arquitectura definida' },
      { period: 'Semanas 3-6', label: '30 días', focus: 'Core Backend', activities: ['API principal, auth, RBAC.', 'Modelo de datos y lógica de decisión.', 'Logs y trazabilidad.'], milestone: 'Backend + Decision Engine' },
      { period: 'Semanas 7-10', label: '60 días', focus: 'Frontend + Integraciones', activities: ['UI principal y onboarding.', 'Integraciones externas (pagos, agendamiento, notificaciones).', 'QA inicial sobre flujo completo.'], milestone: 'Flujo principal completo' },
      { period: 'Semanas 11-12', label: '90 días', focus: 'Deploy + Cierre', activities: ['Optimización de infraestructura.', 'Auditoría de seguridad y reglas críticas.', 'Deploy final y documentación.'], milestone: 'Producto en producción' },
    ];

    const team = (p.team && p.team.length) ? p.team : [
      { name: 'Carlos Lazo', email: 'carlos@niuro.io', role: 'Implementador Principal', responsibilities: 'Ingeniero senior responsable de la construcción del código: Backend, Web Apps, integraciones ML/IA e infraestructura. Lidera la ejecución técnica del sprint.', participation: 'Core Tech', participationNote: 'Dedicado al desarrollo' },
      { name: 'David Contreras', email: 'david@niuro.io', role: 'Tech Lead Interno', responsibilities: 'Soporte técnico y revisión de arquitectura end-to-end. Desbloquea dependencias complejas, audita la calidad del código y asegura mejores prácticas de seguridad e infraestructura.', participation: 'Soporte y QA', participationNote: 'Acompañamiento técnico' },
      { name: 'Tomás Ffrench-Davis', email: 'tomas@niuro.io', role: 'Key Account Manager', responsibilities: 'Managing Director México. Punto de contacto principal día a día para el equipo del cliente. Asegura cumplimiento de tiempos, hitos de pago y fluidez en la comunicación.', participation: 'Gestión / KAM', participationNote: 'Coordinación de negocio' },
    ];

    const risks = (p.risks && p.risks.length === 4) ? p.risks : [
      { icon: '⤨', title: 'Cambios drásticos de alcance', body: 'Mitigación: el modelo Sprint protege fechas y entregables. Si el alcance requiere crecer sustancialmente a mitad del proyecto, documentamos el nuevo requerimiento y extendemos el sprint de manera formal y transparente.' },
      { icon: '⤢', title: 'Dependencias técnicas externas', body: 'Mitigación: realizamos pruebas de integración con servicios externos del cliente en las primeras 2 semanas para identificar bloqueos técnicos tempranos y ajustar la arquitectura a tiempo.' },
      { icon: '◴', title: 'Retrasos en accesos (Onboarding)', body: 'Mitigación: previo al arranque, el KAM coordina el checklist de onboarding para obtener accesos a infraestructura, repositorios y documentación, garantizando arranque efectivo el día uno.' },
      { icon: '◯', title: 'Alineación con el negocio', body: 'Mitigación: el KAM mantiene la perspectiva estratégica para asegurar que las decisiones técnicas resuelvan problemas reales del cliente, evitando la sobre-ingeniería.' },
    ];

    return `
    <div class="page">
      <div class="header">
        ${logoBlockClient(client)}
        ${logoBlockNiuro()}
      </div>
      <div class="doc-title">
        <div class="eyebrow">Propuesta comercial · Project Sprint · ${date}</div>
        <h1>Sprint <em>para ${clientName}</em></h1>
        <div class="sub">${industry !== P ? industry + ' · ' : ''}${country !== P ? country + ' · ' : ''}${duration !== P ? duration : ''}</div>
      </div>
      <div class="blue-box">
        <div class="blue-box-header">
          <span>Project Sprint (Consultoría)</span>
          <span>${date}</span>
        </div>
        <div class="summary-text">${summary}</div>
        <div class="context-box">
          <div class="context-box-title"><span>ⓘ</span> Contexto del Cliente</div>
          <p>${contextParagraph}</p>
          <div class="data-title">Datos clave:</div>
          <ul>${dataPoints.map(d => `<li>${d}</li>`).join('')}</ul>
          <div style="margin: 10px 0 0 0">
            <div class="data-title">Inicio del Sprint:</div>
            <p style="font-size:9px;margin:0;">Arranque formal el <strong>${startDate}</strong>. Contrato por ${duration}.</p>
          </div>
        </div>
        <div class="badges">${badges.map(b => badge(b.icon, b.text)).join('')}</div>
        <div class="highlight-text">${highlightInvest}</div>
      </div>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.objective}</div>
        1. Objetivo y enfoque del servicio
      </div>
      <div class="grid-2">
        ${objectiveCards.map((c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('objective', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
            ${c.pill ? `<span class="tag-pill">${c.pill}</span>` : ''}
          </div>
        `).join('')}
      </div>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.scope}</div>
        2. Alcance del sprint
      </div>
      <div class="grid-2">
        ${scopeCards.map((c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('scope', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
          </div>
        `).join('')}
      </div>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.govern}</div>
        3. Forma de trabajo y gobernanza
      </div>
      <div class="grid-2">
        ${govCards.map((c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('governance', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
            ${c.pill ? `<span class="tag-pill">${c.pill}</span>` : ''}
          </div>
        `).join('')}
      </div>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.roadmap}</div>
        Roadmap de Ejecución (Plan 30/60/90 días)
      </div>
      <table>
        <thead><tr><th style="width:15%">Tramo</th><th style="width:20%">Enfoque</th><th style="width:45%">Actividades clave</th><th style="width:20%">Entregables</th></tr></thead>
        <tbody>
          ${roadmap.map(r => `
            <tr>
              <td><div class="bold">${r.period}</div><div class="text-xs text-muted">${r.label}</div></td>
              <td>${r.focus}</td>
              <td><ul>${r.activities.map(a => `<li>${a}</li>`).join('')}</ul></td>
              <td><div class="tag-pill">${r.milestone}</div></td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.team}</div>
        Equipo del Sprint
      </div>
      <table>
        <thead><tr><th style="width:25%">Rol / Perfil</th><th style="width:55%">Responsabilidades</th><th style="width:20%">Participación</th></tr></thead>
        <tbody>
          ${team.map(t => `
            <tr>
              <td>
                <div class="bold">${t.name}</div>
                <div class="text-xs text-muted mt-1">${t.email || ''}</div>
                <span class="tag-pill mt-1">${t.role}</span>
              </td>
              <td>${t.responsibilities}</td>
              <td>
                <div class="bold" style="color:#4b5563">${t.participation}</div>
                <div class="text-xs text-muted mt-1">${t.participationNote}</div>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>

      <div class="pricing-box">
        <div>
          <div class="pricing-text" style="color:#4f46e5;font-size:12px;margin-bottom:4px">Inversión Total del Sprint</div>
          <div style="font-size:10px;color:#6b7280">${p.deliverablesShort || (P + ' (entregables incluidos)')}</div>
          <div style="font-size:9px;color:#9ca3af;margin-top:2px">
            Pagos por hitos: ${milestones.map(m => {
              const dt = m.date ? window.formatDateES(m.date) : P;
              const amt = m.amount ? fmtAmount(m.amount, currency) : P;
              return `${dt} (${amt})`;
            }).join(' · ')}
          </div>
        </div>
        <div style="text-align:right">
          <div class="pricing-price" style="color:#4f46e5">${pricingDisplay}</div>
          <div style="font-size:9px;color:#6b7280;margin-top:2px">${pricing.iva === true ? '+ IVA si aplica' : '+ IVA si aplica'}</div>
        </div>
      </div>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.risks}</div>
        Riesgos y mitigación
      </div>
      <div class="grid-2">
        ${risks.map(r => `
          <div class="card special-card">
            <div class="card-header">
              <div class="card-icon">${r.icon}</div>
              <h3>${r.title}</h3>
            </div>
            <p>${r.body}</p>
          </div>
        `).join('')}
      </div>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.terms}</div>
        Condiciones comerciales
      </div>
      <table>
        <thead><tr><th style="width:20%">Tópico</th><th style="width:45%">Detalle</th><th style="width:15%">Fechas</th><th style="width:20%">Notas</th></tr></thead>
        <tbody>
          <tr>
            <td><div class="bold">Modelo</div><div class="text-xs mt-1">Project Sprint</div></td>
            <td><ul><li>Consultoría cerrada por entregables.</li><li>Inversión total: ${pricingDisplay}.</li></ul></td>
            <td>${duration}</td><td>Precio Fijo</td>
          </tr>
          <tr>
            <td><div class="bold">Arranque</div><div class="text-xs mt-1">Inicio Oficial</div></td>
            <td><ul><li>Fecha confirmada de inicio de operaciones.</li><li>Setup técnico completo y kick-off.</li></ul></td>
            <td>${startDate}</td><td>Kick-off</td>
          </tr>
          <tr>
            <td><div class="bold">Hitos de Pago</div><div class="text-xs mt-1">Desglose</div></td>
            <td><ul>${milestones.map(m => `<li>${m.date ? window.formatDateES(m.date) : P}: ${m.amount ? fmtAmount(m.amount, currency) : P} (${m.note}).</li>`).join('')}</ul></td>
            <td>Mensual</td><td>Transferencia</td>
          </tr>
          <tr>
            <td><div class="bold">Facturación</div><div class="text-xs mt-1">Niuro Chile / México</div></td>
            <td><ul><li>Operación facturada desde Niuro Chile o Niuro México.</li><li>Dirigida a la razón social del cliente confirmada en el contrato.</li></ul></td>
            <td>Según hitos</td><td>+ IVA si aplica</td>
          </tr>
          <tr>
            <td><div class="bold">Continuidad</div><div class="text-xs mt-1">Transición opcional</div></td>
            <td><ul><li>Al finalizar el sprint, opción de pasar a Staff Augmentation.</li><li>Mismo equipo técnico para mantenimiento continuo.</li></ul></td>
            <td>Post-Sprint</td><td>Sin fricción</td>
          </tr>
          <tr>
            <td><div class="bold">Confidencialidad</div><div class="text-xs mt-1">NDA</div></td>
            <td><ul><li>Firma de NDA con representante legal del cliente.</li><li>Protección estricta de propiedad intelectual y datos.</li></ul></td>
            <td>Previo inicio</td><td>Obligatorio</td>
          </tr>
        </tbody>
      </table>

      <div class="disclaimer">
        <p>El cronograma asume la entrega de accesos clave antes del ${startDate}, la disponibilidad oportuna del equipo del cliente para kick-off y check-ins semanales, y la firma de NDA previo al inicio. Cualquier requerimiento no descrito explícitamente en el alcance se considerará un cambio de alcance y podrá extender el plazo o requerir cotización adicional. El equipo de Niuro se compromete a la entrega del producto bajo el modelo de Project Sprint acordado.</p>
      </div>
    </div>`;
  }

  // ============================================================
  // DOC WRAPPER
  // ============================================================
  function renderDocument(proposal) {
    // Always inline the CSS — srcdoc iframes are opaque-origin and cannot
    // resolve relative <link href> paths. The CSS lives as a string in
    // js/proposal-css.js so we don't depend on fetch either (some preview
    // hosts block cross-origin fetches of project files).
    const inner = proposal.mode === 'sprint' ? renderSprint(proposal) : renderStaffAug(proposal);
    const css = (window.NIURO_PROPOSAL_CSS || '');
    return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<title>Propuesta Comercial – ${esc((proposal.client && proposal.client.name) || 'Cliente')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Host+Grotesk:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<style>${css}</style>
</head><body>${inner}</body></html>`;
  }

  // Variant kept for compat — takes explicit CSS override (e.g. for download).
  function renderDocumentStandalone(proposal, proposalCss) {
    const inner = proposal.mode === 'sprint' ? renderSprint(proposal) : renderStaffAug(proposal);
    const css = proposalCss || window.NIURO_PROPOSAL_CSS || '';
    return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<title>Propuesta Comercial – ${esc((proposal.client && proposal.client.name) || 'Cliente')}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Host+Grotesk:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">
<style>${css}</style>
</head><body>${inner}</body></html>`;
  }

  // ============================================================
  // CHECKLIST GENERATOR — scans proposal for pending / weak fields
  // ============================================================
  function generateChecklist(p) {
    const items = [];
    const client = p.client || {};
    const pricing = p.pricing || {};

    if (!client.name) items.push({ kind: 'pending', text: 'Falta el <strong>nombre del cliente</strong> — sin esto el título y badges quedan vacíos.' });
    if (!client.industry) items.push({ kind: 'pending', text: 'Falta la <strong>industria</strong> — aparece en badges y contexto.' });
    if (!client.country) items.push({ kind: 'pending', text: 'Falta el <strong>país</strong> del cliente.' });
    if (!p.summary) items.push({ kind: 'pending', text: 'Resumen ejecutivo del blue-box <strong>sin generar</strong>.' });
    if (!p.context || !p.context.paragraph) items.push({ kind: 'pending', text: 'Contexto del Cliente <strong>vacío</strong> — bloque clave de la página 1.' });
    if (!p.context || !p.context.dataPoints || p.context.dataPoints.length < 4) items.push({ kind: 'review', text: 'Bullets de <strong>datos clave</strong>: revisa que cubran industria, stack, retos y stakeholders.' });

    if (p.mode === 'staff-aug') {
      if (!p.role) items.push({ kind: 'pending', text: 'Falta el <strong>rol/perfil</strong> a contratar.' });
      if (!pricing.monthlyMin) items.push({ kind: 'pending', text: 'Falta el <strong>presupuesto mensual</strong> (costo empresa).' });
      if (pricing.monthlyMin && !pricing.monthlyMax) items.push({ kind: 'review', text: 'Solo definiste el monto mínimo. ¿Quieres dar un <strong>rango</strong> (min–max) para ampliar pool de perfiles?' });
      items.push({ kind: 'review', text: 'Cláusula de absorción: confirma con cliente que entiende los <strong>3-5 cuotas + 17%</strong>.' });
      items.push({ kind: 'review', text: 'Presencialidad: revisa que el esquema de oficina vs remoto esté claro o explícitamente pendiente.' });
    } else {
      if (!pricing.total) items.push({ kind: 'pending', text: 'Falta el <strong>precio total</strong> del sprint.' });
      if (!pricing.startDate) items.push({ kind: 'pending', text: 'Falta la <strong>fecha de inicio</strong> oficial del sprint.' });
      if (!pricing.milestones || !pricing.milestones.some(m => m.date && m.amount)) {
        items.push({ kind: 'pending', text: '<strong>Hitos de pago</strong> sin fechas o montos confirmados.' });
      } else if (pricing.milestones.length < 3) {
        items.push({ kind: 'review', text: 'Solo hay ' + pricing.milestones.length + ' hito(s) de pago. El estándar es 4 (20% setup + 3 cuotas).' });
      }
      if (!p.duration) items.push({ kind: 'pending', text: 'Falta la <strong>duración</strong> del sprint (en meses).' });
      items.push({ kind: 'review', text: 'Confirma que el NDA con representante legal del cliente está coordinado <strong>antes del inicio</strong>.' });
      items.push({ kind: 'review', text: 'Razón social, RUT y representante legal del cliente: revisa que sean los oficiales.' });
    }

    items.push({ kind: 'review', text: 'Voz Tomás: revisa que no aparezcan <strong>palabras prohibidas</strong> (robusto, transformador, potenciar, guion largo —).' });
    items.push({ kind: 'review', text: 'Tono: la propuesta debe sentirse <strong>founder a founder</strong>, no consultora corporativa.' });
    items.push({ kind: 'review', text: 'Cards: máximo <strong>35 palabras y 2 frases</strong> por descripción — recorta si exceden.' });
    items.push({ kind: 'ok', text: 'CSS de impresión OK — `break-inside: avoid` aplicado en tablas, blue-box, pricing-box.' });
    items.push({ kind: 'ok', text: 'Templates embebidos desde el design system — no dependes de adjuntos externos.' });

    return items;
  }

  window.NiuroTemplates = {
    renderDocument,
    renderDocumentStandalone,
    generateChecklist,
  };
})();
