/* ============================================================
   Proposal HTML generators (Staff Aug + Project Sprint)
   These output a full HTML document string to be loaded into the
   preview iframe via srcdoc and to be downloaded as-is.
   Markup matches the existing Genspark proposals 1:1.
   ============================================================ */

(function () {
  const P = '<span class="pending">Pendiente por confirmar</span>';
  const esc = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  const orP = (v) => (v && String(v).trim() ? esc(v) : P);
  const orPLine = (v) => (v && String(v).trim() ? v : P);

  function logoBlockClient(client) {
    if (client && client.logoSrc) {
      return `<img src="${esc(client.logoSrc)}" alt="${esc(client.name || 'Cliente')}" class="logo-client" style="height: 50px; object-fit: contain;">`;
    }
    return `<div class="logo-client"><div class="placeholder">${esc((client && client.name) || 'Logo cliente')}</div></div>`;
  }

  function logoBlockNiuro() {
    // Logo oficial Niuro inline (logo_niuro_negro.svg) — cerebro gold + wordmark navy
    return `<svg class="logo-niuro" viewBox="0 0 939 301" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linejoin:round;stroke-miterlimit:2;"><path d="M884.2,214.2c-61.6,44.3 -131.6,-19 -96.6,-80c23.9,-41.7 115.1,-42.8 117.4,35c0.8,25.7 -17.8,42.4 -20.8,45l-71.3,-73c-28.9,37.5 15.7,85.6 51.8,58c25.8,-19.7 17.7,-71.1 -23.6,-71.8c-16.4,-0.3 -26.6,11.9 -28.2,13.8l71.3,73Z" style="fill:#141241;"/><path d="M438.5,134.9c-16.3,-15.2 -36,-8.3 -45.3,4.7c-7.7,10.8 -2.2,75.7 -4.8,84.2c-1.6,5.2 -22.2,3.3 -23.7,1.6c-2.4,-2.7 -2.2,-78.7 -1.5,-81.2c14.3,-48.6 70.5,-42.4 89.4,-27.7c22.8,17.8 19.6,31.6 19.9,105c0,6.4 -7.8,6.1 -20.2,5.5c-4.3,-0.2 -4.4,-1.1 -4.5,-5.5c-1.2,-59.2 3.4,-72.7 -9.3,-86.6Z" style="fill:#141241;"/><path d="M660.5,216.3c-36.6,26.6 -89.7,9.7 -91.1,-36.6c-0.2,-5.6 -2,-67.2 0.6,-70.4c1.2,-1.5 21.8,-3.4 23.9,1.6c1.2,3 -0.6,73.1 2.1,79.5c1.2,2.9 11.5,23 36.1,16.5c17.4,-4.6 19,-18.7 19.3,-20.9c3.3,-28.5 -1,-76.1 3.5,-77.8c0.3,-0.1 20.6,-2 22.3,1c0.4,0.6 2.2,72.9 -2,84.9c-0.7,2 -4.6,13.2 -14.6,22.2Z" style="fill:#141241;"/><path d="M720.8,122c1.3,-1.1 1.3,-0.9 2.5,-1.9c0.6,-0.5 0.4,-0.5 0.9,-1c12.7,-10.5 35.6,-12.2 37.4,-10.6c1.8,1.5 1.7,13.4 1.7,14.5c-0.1,7.1 -3.1,5.1 -9.8,6.9c-1.3,0.3 -10,2.7 -14.1,8.3c-10,13.4 -3.8,68.1 -5.5,85.1c-0.5,4.6 -14.6,3.8 -20.2,3.5c-6.7,-0.3 -4.6,-13 -4.6,-20.2c0.4,-67 -1.5,-68.8 11.7,-84.8Z" style="fill:#141241;"/><path d="M525.5,107.5c4.9,0.8 6.8,-1.2 7.5,3.3c0,0.2 0,15.3 0,16.6c-0,94.9 0.1,95 -0.4,96.4c-1.7,5.7 -22.2,3.3 -23.4,1.4c-1.9,-2.7 -0.5,-114.1 -0.4,-114.5c0.9,-3.8 13.1,-3.1 16.6,-3.2Z" style="fill:#141241;"/><circle cx="522.6" cy="76" r="14.3" style="fill:#151644;"/><path d="M56.9,51.2c1.5,-0.9 1.4,-0.9 3,-1.8c0.9,-0.5 64.1,-38.1 64.2,-38.1c1,-0.5 1.2,-0.7 11.3,4.1c20.8,10 20.9,10 21,10c1.8,0.1 29.9,-15 31.8,-14.5c1.7,0.5 1.6,0.7 19.6,11.5c8.3,5 47.9,28.2 48.7,29c1.1,1.2 0.6,24.6 0.9,36.6c0.1,2.1 1.5,2 13.1,8.6c12,6.7 22,11.6 22.6,13.1c0.3,0.7 0.4,48.9 0.4,53.2c0.1,26.4 0.1,26.4 -0.1,27c-0.4,1.1 -32.4,20.2 -34.4,21.7c-1.7,1.2 -1.2,2.4 -1.7,20.1c-0.4,12.7 0.4,13.5 -2.3,15.1c-3.7,2.2 -41.7,24.8 -46.9,27.8c-19.8,11.3 -20,11.7 -21.4,11.2c-2.3,-0.9 -5.5,-2.1 -27.5,-13.7c-3.6,-1.9 -3.8,-0.8 -7.4,1.1c-25.7,13.2 -25.6,13.4 -26.4,13.4c-1,-0 -68.2,-40.2 -68.3,-40.4c-1.7,-1.6 -0.5,-32.3 -2,-33.8c-0.8,-0.8 -19.5,-12.2 -21.2,-13.2c-13.7,-8.3 -13.9,-8.5 -14.1,-9.8c-0,-0.2 0.4,-75.5 0.5,-78.9c0,-2.2 2.8,-2.8 17.3,-11c2.7,-1.5 14.8,-8.2 16.1,-8.9c2.6,-1.4 1.9,-3.7 2,-8.5c0.6,-28.3 0.2,-28.5 1.2,-30.7l15.5,158.5c-1.1,2.3 -0.6,23.2 0.1,25.4c0.6,2 1.2,1.6 49.6,30.8c2.9,1.8 3.1,2.7 6.1,1.1c3.3,-1.7 6.6,-3.5 9.9,-5.2c9,-4.7 9.3,-4.8 9.3,-6.6c0.1,-7.1 1,-87.6 0.3,-89.1c-1.1,-2.5 -19.7,4.4 -24.8,-4.1c-4.8,-7.8 -0.7,-20.9 13.9,-16.6c1.4,0.4 10.6,2.2 11,-0c0,-0.2 0,-43.6 0,-103.9c0,-2.4 -0.7,-2.4 -11.6,-7.7c-9.3,-4.5 -9.7,-4.9 -12.4,-3.4c-8.1,4.6 -49.9,29.4 -51,30.7c-1.3,1.5 -0.6,29.7 -0.3,30.4c1.2,2.8 14.6,4.9 18.1,9.6c7.8,10.3 -5.7,24.1 -16.7,14.7c-3.3,-2.9 -13.6,-9.8 -14.7,-9.7c-0.4,0 -22.6,11.8 -23,12.9c-0.2,0.6 -0.7,26.3 -0.4,26.9c1.2,2 11.7,-0.7 12.7,-1c11.9,-3.1 19.9,11.9 9.3,19.8c-6.1,4.6 -22.2,-1.4 -22.1,2.2c0.1,13.6 0,13.8 1,14.5c0.6,0.5 18,11.6 20.5,12.7c4.8,2.1 18.4,-11.2 22.3,-11.9c11.9,-2.3 19.6,14.2 7.3,20.9c-1.7,0.9 -6.1,1.8 -7.9,2.5c-3.6,1.5 -3.3,1.8 -6.5,4.1l-15.5,-158.5l166.6,134.2c0.6,-0.5 4.4,-4.2 9.1,-3.5c4.6,0.7 18.6,12.7 21.6,12.8c1.8,0.1 22.3,-13.1 22.8,-13.8c0.5,-0.7 0.7,-14.5 0.6,-14.7c-0.6,-1.4 -10.5,0.2 -16,0.1c-12.9,-0.4 -13.7,-14.6 -7.2,-19.4c6.1,-4.6 12.9,-1.3 13.4,-1.2c2.5,0.8 9.2,1 9.8,0.1c0.2,-0.4 -0.1,-26.1 -0.5,-26.7c-1,-1.4 -1.2,-1.1 -18,-10.4c-3.8,-2.1 -4,-3.6 -7.7,-1.4c-13.8,8.3 -12.6,10.5 -17.4,11.2c-11.2,1.6 -14.4,-7.1 -13.5,-12.3c1.9,-10.9 8.7,-7.1 18.8,-13.7c1.8,-1.2 1.3,-1.7 1.1,-24c-0.1,-5.7 1.8,-7 -3.1,-9.8c-10.2,-5.9 -49.1,-29.2 -49.7,-29.4c-1.5,-0.4 -21.4,9.5 -21.7,10.1c-0.4,0.9 -0.2,67.5 -0.2,81.7c0,24.5 -0.2,25.2 1,25.3c7.7,0.8 14.1,-3.8 19.4,-0.8c5.5,3.1 6.5,6.6 5.9,11.9c-0.5,4.2 -5.5,8.8 -7.2,8.8c-18.2,-0.2 -19.1,-0.9 -19.3,0.7c-0.1,1.1 0.4,68.8 0.4,74.8c0.1,14.4 -0.4,15.1 1.9,16.3c13.5,7.1 18.7,10.2 20.9,9.1c0.9,-0.4 49.7,-29.4 50.7,-30.1c0.9,-0.6 0.9,-0.8 1,-12.9c0.1,-14.3 0.5,-14.5 -0.4,-15.4c-3,-3 -9.1,-4.2 -10,-4.3c-7.4,-1.5 -13.9,-10.8 -6.4,-19l-166.6,-134.2Z" style="fill:#ffd067;"/><path d="M99.4,62c8,-7.3 16,-0.8 17.8,3.7c1.2,3.2 0.6,3.8 5.9,7.7c4.1,3 3.4,3.6 3.4,6.4c0,3.3 0.3,39.9 0,41.1c-0.4,1.7 -22.8,17 -23.4,18.2c-0.7,1.3 -0.2,27 -0.2,27c0.5,1.5 21.4,10.4 23,11.6c0.9,0.7 0.7,0.9 0.7,27.5c0,17.8 0.3,18.2 -1.5,20c-10.8,10.4 -7.8,14.1 -15.3,16.1c-14.8,4 -19.4,-18.1 -5.3,-21.4c4,-0.9 5,-1.1 5.4,-8c0.2,-4.4 0.1,-22.7 0.1,-22.9c-0.5,-2.5 -22.4,-10.5 -23.3,-12.9c-0.1,-0.2 -0.6,-43.4 -0.6,-43.8c0.2,-1.7 0.6,-1.6 16.7,-13.2c6.4,-4.6 7.1,-4.5 7.1,-7.7c0.2,-27.2 -0.1,-27.5 -1.5,-28.8c-1.5,-1.4 -11.5,-3.3 -12.1,-10.3c-0.7,-8 1.7,-9.1 3.2,-10.5Z" style="fill:#ffd067;"/><path d="M191.7,72.1c3,-3 2.6,-3.3 4.5,-7c3.3,-6.3 12,-8.1 16.7,-4c9.7,8.4 1.3,18.6 -3.2,19.7c-0.6,0.1 -5.5,1.3 -6.8,3.8c-0.6,1.2 -0.3,28.2 -0.2,28.4c0.4,1.4 21.7,16.1 23.1,17.5c0.7,0.7 0.6,0.9 0.6,34.4c0,11.2 0.6,11.9 -2,13.2c-20,9.8 -21.3,9.2 -21.3,11.7c-0.8,28.1 -0.1,29.4 3.2,29.9c1.2,0.2 9.9,1.3 11,9.9c1.4,11.5 -15.3,18.4 -21.5,5.3c-3.4,-7.2 -7.2,-8.5 -8.7,-10.9c-0.6,-1 -0.4,-45 -0.1,-45.6c0.6,-1.4 22.1,-10.5 23.3,-11.7c1,-1.1 0.4,-24.1 0.4,-26.2c-0,-0.9 -0,-1.1 -7.2,-6.5c-15.4,-11.5 -16.6,-11.8 -16.7,-13.7c-0,-0.1 -0,-42.6 0,-43.2c0,-1.8 0.8,-1.4 5.1,-5.1Z" style="fill:#ffd067;"/></svg>`;
  }

  function badge(icon, text) {
    // text often arrives already-escaped from upstream esc() calls; render as-is to avoid double escape.
    return `<div class="badge"><span class="ico">${icon}</span> ${text}</div>`;
  }

  // ============================================================
  // SVG icons (Lucide-inspired strokes, 18px). Mapeados por uso
  // semántico para que cada card tenga el ícono correcto.
  // ============================================================
  const SVG_ATTRS =
    'width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    // Objective cards
    target: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>`,
    sparkles: `<svg ${SVG_ATTRS}><path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3z"/></svg>`,
    gauge: `<svg ${SVG_ATTRS}><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>`,
    users: `<svg ${SVG_ATTRS}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
    // Scope (30/60/90)
    plug: `<svg ${SVG_ATTRS}><path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z"/></svg>`,
    search: `<svg ${SVG_ATTRS}><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>`,
    rocket: `<svg ${SVG_ATTRS}><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/></svg>`,
    cog: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
    shieldCheck: `<svg ${SVG_ATTRS}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>`,
    trendingUp: `<svg ${SVG_ATTRS}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
    // Governance
    userCog: `<svg ${SVG_ATTRS}><circle cx="9" cy="7" r="4"/><path d="M16 22h6"/><circle cx="19" cy="11" r="3"/><path d="M19 8v1"/><path d="M19 13v1"/><path d="m15.6 9.4.9.5"/><path d="m21.5 12.1.9.5"/><path d="m15.6 12.6.9-.5"/><path d="m21.5 9.9.9-.5"/><path d="M5 22v-2a4 4 0 0 1 4-4h3"/></svg>`,
    refresh: `<svg ${SVG_ATTRS}><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 21v-5h5"/></svg>`,
    chart: `<svg ${SVG_ATTRS}><path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`,
    key: `<svg ${SVG_ATTRS}><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
    // Risks (todos coral, distintos shapes para no ser monótono)
    alertTri: `<svg ${SVG_ATTRS}><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    network: `<svg ${SVG_ATTRS}><rect x="9" y="2" width="6" height="6"/><rect x="16" y="16" width="6" height="6"/><rect x="2" y="16" width="6" height="6"/><path d="M5 16v-4h14v4"/><path d="M12 12V8"/></svg>`,
    clock: `<svg ${SVG_ATTRS}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    messages: `<svg ${SVG_ATTRS}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>`,
    // Absorption
    fileSign: `<svg ${SVG_ATTRS}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M10.42 12.61a2.1 2.1 0 1 1 2.97 2.97L7.95 21 4 22l.99-3.95z"/></svg>`,
    // Section headers (bigger contrast, gold sobre navy)
    layers: `<svg ${SVG_ATTRS}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`,
    briefcase: `<svg ${SVG_ATTRS}><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>`,
    timeline: `<svg ${SVG_ATTRS}><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/><circle cx="6" cy="6" r="1.5" fill="currentColor"/><circle cx="11" cy="12" r="1.5" fill="currentColor"/><circle cx="17" cy="18" r="1.5" fill="currentColor"/></svg>`,
    teamGroup: `<svg ${SVG_ATTRS}><circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/></svg>`,
    fileContract: `<svg ${SVG_ATTRS}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="15" y2="17"/></svg>`,
  };
  const SECTION_ICONS = {
    objective: ICONS.target,
    scope: ICONS.layers,
    govern: ICONS.briefcase,
    roadmap: ICONS.timeline,
    team: ICONS.teamGroup,
    risks: ICONS.alertTri,
    terms: ICONS.fileContract,
  };
  // Catálogos por sección (orden importa: matchea el orden del array de cards)
  const ICON_SETS = {
    objective: ['target', 'sparkles', 'gauge', 'users'],
    scope: ['plug', 'search', 'rocket', 'cog', 'shieldCheck', 'trendingUp'],
    governance: ['userCog', 'refresh', 'chart', 'key'],
    risks: ['alertTri', 'network', 'clock', 'messages'],
  };
  function iconFor(section, idx) {
    const set = ICON_SETS[section] || [];
    return ICONS[set[idx % set.length]] || ICONS.target;
  }

  function fmtCLP(n) {
    return 'CLP ' + Number(n).toLocaleString('es-CL');
  }
  function fmtUSD(n) {
    return '$' + Number(n).toLocaleString('en-US') + ' USD';
  }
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
    const dataPoints =
      p.context && p.context.dataPoints && p.context.dataPoints.length
        ? p.context.dataPoints
        : [
            'Industria y foco: ' + P,
            'Stack y capacidades objetivo: ' + P,
            'Retos principales: ' + P,
            'Urgencia: ' + P,
            'Stakeholders involucrados: ' + P,
          ];

    const badges =
      p.badges && p.badges.length
        ? p.badges
        : [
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

    const objectiveCards =
      p.cards && p.cards.objective && p.cards.objective.length === 4
        ? p.cards.objective
        : [
            {
              icon: '▤',
              title: `El filtro de Niuro`,
              body: `Menos del 4% de los perfiles que postulan pasan nuestro proceso. ${clientName !== P ? clientName : 'El cliente'} no entrevista candidatos genéricos, entrevista el shortlist ya validado.`,
              pill: 'Filtro < 4%',
            },
            {
              icon: '✦',
              title: 'Velocidad de impacto',
              body: 'El perfil llega sabiendo el stack. No hay rampa de 60 días. Un ingeniero validado se integra a la base de código en días, no semanas.',
              pill: 'Velocidad de impacto',
            },
            {
              icon: '↗',
              title: 'Integración real al equipo',
              body: `El ingeniero trabaja como parte del equipo de ${clientName !== P ? clientName : 'el cliente'}, con ownership real, no como proveedor externo de horas.`,
              pill: 'Integración real',
            },
            {
              icon: '◍',
              title: 'Seguimiento activo',
              body: 'Hacemos seguimiento del engagement durante todo el contrato. No entregamos el perfil y desaparecemos: KAM dedicado por cuenta.',
              pill: 'Seguimiento activo',
            },
          ];

    // Scope cards fallback — actividades concretas del perfil, sin tramos por días.
    const scopeCards =
      p.cards && p.cards.scope && p.cards.scope.length === 6
        ? p.cards.scope
        : [
            {
              icon: '⌁',
              title: 'Contribución técnica directa',
              body: 'Desarrollo sobre componentes críticos del stack. El perfil llega sabiendo, los primeros commits son reales, no de onboarding.',
            },
            {
              icon: '⌕',
              title: 'Definición técnica de funcionalidades',
              body: 'Diseño e implementación de nuevas funcionalidades desde la propuesta hasta el despliegue, en conjunto con producto y UX.',
            },
            {
              icon: '✳',
              title: 'Trabajo con stack específico del cliente',
              body: 'El dominio del stack solicitado es criterio de entrada al proceso de selección de Niuro, no algo que se aprende en el trabajo.',
            },
            {
              icon: '⌘',
              title: 'Optimización del core técnico',
              body: 'Foco en performance, calidad de código y trazabilidad sobre los componentes que más impactan el producto.',
            },
            {
              icon: '◫',
              title: 'Colaboración multidisciplinaria',
              body: 'Trabajo conjunto con equipos de producto, UX y backend. Comunicación y criterio de producto evaluados antes del shortlist.',
            },
            {
              icon: '↗',
              title: 'Aporte de criterio, no solo ejecución',
              body: 'El perfil propone, no solo implementa. Priorizamos ingenieros con visión de producto, no implementadores ciegos.',
            },
          ];

    // Governance cards fallback — sin tramos de tiempo (Carlos Waech, 19 May 2026).
    const govCards =
      p.cards && p.cards.governance && p.cards.governance.length === 4
        ? p.cards.governance
        : [
            {
              icon: '⌖',
              title: 'Integración directa al equipo',
              body: 'El perfil opera como parte del equipo del cliente, no como proveedor externo. Interacción diaria con stakeholders clave.',
              pill: 'Integración',
            },
            {
              icon: '◴',
              title: 'Iteración con feedback continuo',
              body: 'Metodología iterativa. No esperamos al mes 3 para validar: ajustes y mejoras se aplican desde la primera semana.',
              pill: 'Iterativo',
            },
            {
              icon: '◔',
              title: 'Ownership y autonomía desde el día uno',
              body: 'El perfil tiene responsabilidad propia sobre su área. No reportamos horas, reportamos impacto y entregas.',
              pill: 'Ownership',
            },
            {
              icon: '◆',
              title: 'KAM activo de Niuro',
              body: 'Seguimiento semanal del engagement por parte del KAM de la cuenta, no solo en caso de problema. Actuamos rápido ante señales tempranas.',
              pill: 'KAM activo',
            },
          ];

    // Roadmap fallback (Carlos Waech, 19 May 2026):
    // Tramos sin números de días — el perfil ya sabe el stack, no hay onboarding lento.
    const roadmap =
      p.roadmap && p.roadmap.length === 4
        ? p.roadmap
        : [
            {
              period: 'Arranque',
              label: 'Inmersión',
              focus: 'El perfil ya sabe el stack, solo necesita contexto del negocio',
              activities: [
                'Accesos, repositorios y alineación con stakeholders.',
                'Lectura de la base de código y contexto del producto.',
              ],
              milestone: 'Contexto cubierto',
            },
            {
              period: 'Primeras entregas',
              label: 'Contribuciones concretas',
              focus: 'Commits reales al repositorio en las primeras semanas',
              activities: [
                'Quick wins identificados y resueltos.',
                'Primeras iteraciones sobre componentes críticos.',
              ],
              milestone: 'Primer impacto visible',
            },
            {
              period: 'Integración plena',
              label: 'Propuesta técnica',
              focus: 'El perfil propone, no solo ejecuta',
              activities: [
                'Definición técnica de nuevas funcionalidades.',
                'Trabajo conjunto con producto, UX y backend.',
              ],
              milestone: 'Ownership técnico compartido',
            },
            {
              period: 'Autonomía y ownership',
              label: 'Parte del equipo',
              focus: 'Responsabilidad propia sobre su área',
              activities: [
                'Liderazgo técnico en su scope dentro del producto.',
                'Mentoría informal y elevación del estándar del equipo.',
              ],
              milestone: 'Integración plena',
            },
          ];

    const team =
      p.team && p.team.length
        ? p.team
        : [
            {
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
            },
          ];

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

    const risks =
      p.risks && p.risks.length === 4
        ? p.risks
        : [
            {
              icon: '✎',
              title: 'Alcance poco definido',
              body: 'Mitigación: alineamos prioridades desde el inicio, traducimos el dolor de negocio en foco operativo y hacemos seguimiento continuo para que el perfil no se absorba por urgencias desconectadas del objetivo.',
            },
            {
              icon: '⤢',
              title: 'Dependencias internas del cliente',
              body: 'Mitigación: trabajamos con visibilidad sobre stakeholders, bloqueos y decisiones pendientes para que la persona asignada tenga contexto, capacidad de avanzar y ownership real.',
            },
            {
              icon: '◴',
              title: 'Onboarding lento por accesos',
              body: 'Mitigación: activamos un checklist de inicio y empujamos la coordinación de accesos, herramientas y documentación desde la primera semana.',
            },
            {
              icon: '❞',
              title: 'Alineación cultural y comunicación',
              body: 'Mitigación: filtramos capacidad de comunicación, seniority y encaje con un entorno donde el rol debe convivir con negocio, producto y operación.',
            },
          ];

    // Cláusula de incorporación directa al payroll (Carlos Waech, 19 May 2026).
    // OPCIONAL: solo se renderiza si proposal.absorption.enabled === true.
    // Variantes según installments: 1 (pago único, default), 3 o 5 cuotas mensuales.
    const absorptionCfg = p.absorption || { enabled: false, installments: 1 };
    const absorptionEnabled = absorptionCfg.enabled === true;
    const absorptionInstallments = [1, 3, 5].includes(absorptionCfg.installments)
      ? absorptionCfg.installments
      : 1;

    let absorptionExample = '';
    if (absorptionEnabled && monthlyMin) {
      const annualized = monthlyMin * 12;
      const comp = Math.round(annualized * 0.17);
      const perInstallment = Math.round(comp / absorptionInstallments);
      const paymentLine =
        absorptionInstallments === 1
          ? `<li>Forma de pago: <strong>una sola exhibición, previa a la transición al payroll</strong></li>`
          : `<li>Forma de pago: <strong>${absorptionInstallments} cuotas mensuales iguales de ${fmtAmount(perInstallment, currency)}</strong>, comenzando previo a la transición</li>`;
      absorptionExample = `
        <div style="margin-top: 10px">
          <div style="font-size: 10px; font-weight: 700; margin-bottom: 5px; color: #111827;">Ejemplo aplicado (base referencial ${fmtAmount(monthlyMin, currency)} / mes):</div>
          <ul>
            <li>Tarifa mensual referencial: ${fmtAmount(monthlyMin, currency)}</li>
            <li>Valor anualizado del contrato: ${fmtAmount(annualized, currency)}</li>
            <li>Compensación por incorporación directa: <strong>${fmtAmount(comp, currency)}</strong></li>
            ${paymentLine}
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
          <ul>${dataPoints.map((d) => `<li>${d}</li>`).join('')}</ul>
        </div>
        <div class="badges">${badges.map((b) => badge(b.icon, b.text)).join('')}</div>
        <div class="highlight-text">${highlightInvest}</div>
      </div>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.objective}</div>
        1. Por qué Niuro
      </div>
      <div class="grid-2">
        ${objectiveCards
          .map(
            (c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('objective', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
            ${c.pill ? `<span class="tag-pill">${c.pill}</span>` : ''}
          </div>
        `
          )
          .join('')}
      </div>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.scope}</div>
        2. Alcance del perfil
      </div>
      <div class="grid-2">
        ${scopeCards
          .map(
            (c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('scope', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.govern}</div>
        3. Cómo trabajamos
      </div>
      <div class="grid-2">
        ${govCards
          .map(
            (c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('governance', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
            ${c.pill ? `<span class="tag-pill">${c.pill}</span>` : ''}
          </div>
        `
          )
          .join('')}
      </div>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.roadmap}</div>
        Roadmap de Ejecución
      </div>
      <table>
        <thead>
          <tr><th style="width:15%">Tramo</th><th style="width:22%">Enfoque</th><th style="width:43%">Actividades clave</th><th style="width:20%">Hitos</th></tr>
        </thead>
        <tbody>
          ${roadmap
            .map(
              (r) => `
            <tr>
              <td><div class="bold">${r.period}</div><div class="text-xs text-muted">${r.label}</div></td>
              <td>${r.focus}</td>
              <td><ul>${(r.activities || [])
                .slice(0, 2)
                .map((a) => `<li>${a}</li>`)
                .join('')}</ul></td>
              <td><div class="tag-pill">${r.milestone}</div></td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.team}</div>
        Equipo propuesto
      </div>
      <table>
        <thead><tr><th style="width:30%">Rol</th><th style="width:50%">Responsabilidades</th><th style="width:20%">Valor mensual</th></tr></thead>
        <tbody>
          ${team
            .map(
              (t) => `
            <tr>
              <td>
                <div class="bold">${t.role}</div>
                <div class="text-xs text-muted mt-1">${t.stack}</div>
                <div class="text-xs text-muted mt-1">${t.modality || ''}</div>
                <span class="tag-pill mt-1">Rol crítico</span>
              </td>
              <td><ul>${(t.responsibilities || [])
                .slice(0, 4)
                .map((r) => `<li>${r}</li>`)
                .join('')}</ul></td>
              <td>
                <div class="bold" style="color:var(--cobalt);font-size:13px">${t.valueMain}</div>
                <div class="text-xs text-muted">${t.valueMainNote || ''}</div>
                ${t.valueAlt ? `<div style="margin:6px 0;border-top:1px solid var(--bord-hair)"></div><div class="bold" style="color:var(--cobalt);font-size:13px">${t.valueAlt}</div><div class="text-xs text-muted">${t.valueAltNote || ''}</div>` : ''}
              </td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.risks}</div>
        Riesgos y mitigación
      </div>
      <div class="grid-2">
        ${risks
          .map(
            (r, i) => `
          <div class="card special-risk">
            <div class="card-header">
              <div class="card-icon">${iconFor('risks', i)}</div>
              <h3>${r.title}</h3>
            </div>
            <p>${r.body}</p>
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="page">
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
            <td><ul><li>Dedicación mensual renovable. El perfil opera como parte del equipo del cliente, con ownership real desde el primer día.</li><li>Esquema final de presencialidad: ${P}.</li></ul></td>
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

      ${
        absorptionEnabled
          ? `
      <div class="special-card">
        <div class="card-header">
          <div class="card-icon">${ICONS.fileSign}</div>
          <h3>Cláusula de incorporación directa al payroll del Cliente</h3>
        </div>
        <p>
          En caso de que el Cliente desee incorporar directamente al perfil provisto por Niuro a su plantilla (payroll), se requiere cumplir las siguientes condiciones de manera previa e ineludible:
        </p>
        <ul>
          <li>(a) Haber completado un mínimo de <strong>6 meses de servicio activo</strong> bajo el presente acuerdo.</li>
          <li>(b) Notificar a Niuro con al menos <strong>30 días de anticipación por escrito</strong>.</li>
          <li>(c) Pagar una <strong>compensación equivalente al 17%</strong> del valor anualizado del contrato vigente para ese perfil, calculado sobre la tarifa mensual al momento de la solicitud${
            absorptionInstallments === 1
              ? ', en <strong>una sola exhibición</strong>'
              : `, pagadero en <strong>${absorptionInstallments} cuotas mensuales iguales</strong>`
          }.</li>
          <li>(d) La incorporación solo podrá formalizarse <strong>una vez que Niuro haya recibido y confirmado el pago${absorptionInstallments === 1 ? '' : ' completo de las cuotas acordadas'}</strong>. No hay posibilidad de transición al payroll mientras la compensación esté pendiente.</li>
        </ul>
        <p>
          Esta cláusula aplica <strong>sin límite de tiempo</strong> mientras el perfil sea provisto por Niuro. No existe ningún período después del cual la incorporación directa sea posible sin compensación.
        </p>
        ${absorptionExample}
      </div>
      `
          : ''
      }

      <div class="disclaimer">
        <p>Esta propuesta está sujeta a dependencias del cliente, incluyendo entrega oportuna de accesos, definición del esquema operativo esperado, feedback ágil y disponibilidad de los stakeholders clave para entrevistas, onboarding y seguimiento. Cualquier alcance fuera del servicio de ingeniería (incluyendo perfiles adicionales, cambios sustantivos de alcance o requerimientos no contemplados en esta propuesta) se cotizará por separado.</p>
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
    const dataPoints =
      p.context && p.context.dataPoints && p.context.dataPoints.length
        ? p.context.dataPoints
        : ['Empresa: ' + P, 'Contacto: ' + P, 'Stack técnico: ' + P, 'Alcance: ' + P];

    const pricing = p.pricing || {};
    const currency = pricing.currency || 'USD';
    const total = pricing.total;
    const startDate = pricing.startDate ? window.formatDateES(pricing.startDate) : P;
    const milestones =
      pricing.milestones && pricing.milestones.length
        ? pricing.milestones
        : [
            { date: null, amount: null, note: 'Setup fee · 20%' },
            { date: null, amount: null, note: 'Cuota 1' },
            { date: null, amount: null, note: 'Cuota 2' },
            { date: null, amount: null, note: 'Cuota final · entrega' },
          ];

    const highlightInvest = total
      ? `Inversión total: ${fmtAmount(total, currency)} + IVA. ${p.deliverablesShort || 'Entregables del sprint incluidos'}. Precio cerrado, sin sorpresas.`
      : P;
    const pricingDisplay = total ? fmtAmount(total, currency) + ' + IVA' : P;

    const badges =
      p.badges && p.badges.length
        ? p.badges
        : [
            { icon: '✚', text: industry !== P ? industry : 'Industria pendiente' },
            { icon: 'ϟ', text: 'Project Sprint' },
            { icon: '<>', text: 'Full Stack' },
            { icon: '◧', text: 'B2C + B2B' },
            { icon: '◯', text: country !== P ? country : 'País pendiente' },
            { icon: '◴', text: duration !== P ? duration : 'Duración pendiente' },
          ];

    const objectiveCards =
      p.cards && p.cards.objective && p.cards.objective.length === 4
        ? p.cards.objective
        : [
            {
              icon: '▣',
              title: 'Entregables Definidos',
              body: 'No pagas por hora ni por perfil mensual; pagas por un proyecto cerrado con entregables y fechas exactas. Hitos claros, precio fijo y total claridad desde el día uno.',
              pill: 'Fixed Price',
            },
            {
              icon: '◫',
              title: 'Prioridad técnica del proyecto',
              body:
                'Convertimos el dolor más importante del cliente en la prioridad de ejecución del sprint, con foco en lo que realmente mueve la aguja. ' +
                P,
              pill: 'Priority',
            },
            {
              icon: '✳',
              title: 'Diferenciador del sprint',
              body:
                'El equipo está listo para lo que hace distinto a este proyecto, ya sea integraciones con IA existente, modelos de datos sensibles o restricciones regulatorias. ' +
                P,
              pill: 'Quality',
            },
            {
              icon: '◍',
              title: 'Equipo Dedicado al Sprint',
              body: 'Asignamos un equipo dedicado al proyecto. Si el alcance crece, el sprint simplemente se extiende. Al finalizar, puedes transicionar a Staff Augmentation sin fricción.',
              pill: 'Sprint Team',
            },
          ];

    const scopeCards =
      p.cards && p.cards.scope && p.cards.scope.length === 6
        ? p.cards.scope
        : [
            {
              icon: '→',
              title: 'Setup & Arquitectura (semanas 1-2)',
              body: 'Setup de repositorios, CI/CD y ambientes. Definición de arquitectura, modelo de datos y plan de integración.',
            },
            {
              icon: '▤',
              title: 'Core Backend (30 días)',
              body: 'API principal, auth, RBAC y modelo de datos cifrado. Motor de decisión por reglas y logs de trazabilidad.',
            },
            {
              icon: '⌘',
              title: 'Frontend + Integraciones (60 días)',
              body: 'UI responsive con flujos principales, pagos, agendamiento y notificaciones. Integraciones externas conectadas.',
            },
            {
              icon: '◧',
              title: 'Módulo específico del cliente (75 días)',
              body: 'Capa diferenciadora del proyecto. ' + P,
            },
            {
              icon: '✦',
              title: 'Funcionalidad diferenciadora (90 días)',
              body: 'Lo que hace único este sprint: interfaz no-code, sandbox de pruebas o equivalente según contexto.',
            },
            {
              icon: '◷',
              title: 'Deploy + Estabilización (90 días)',
              body: 'Optimización de infraestructura, auditoría de seguridad y deploy final a producción con documentación entregada.',
            },
          ];

    const govCards =
      p.cards && p.cards.governance && p.cards.governance.length === 4
        ? p.cards.governance
        : [
            {
              icon: '⌖',
              title: 'Integración al equipo',
              body: 'Canales compartidos y KAM dedicado (Tomás) para alinear avance técnico con objetivos de negocio.',
              pill: 'Collaboration',
            },
            {
              icon: '☑',
              title: 'Cadencia semanal',
              body: 'Check-ins semanales con entregables tangibles, revisión de bloqueos y validación estratégica en lenguaje claro.',
              pill: 'Management',
            },
            {
              icon: '⌥',
              title: 'Developer senior de apoyo',
              body: 'Implementador respaldado por Tech Lead para arquitectura, calidad de código e integraciones complejas.',
              pill: 'Code Quality',
            },
            {
              icon: '◆',
              title: 'Ownership técnico',
              body: 'Niuro asume responsabilidad end-to-end: producto entregado funcionando, documentado y listo para escalar.',
              pill: 'Responsibility',
            },
          ];

    const roadmap =
      p.roadmap && p.roadmap.length === 4
        ? p.roadmap
        : [
            {
              period: 'Semanas 1-2',
              label: 'Onboarding',
              focus: 'Setup & Arquitectura',
              activities: [
                'Setup AWS, repositorios, CI/CD, ambientes.',
                'Definición de arquitectura y modelo de datos.',
                'Pruebas de integración tempranas con servicios externos.',
              ],
              milestone: 'Arquitectura definida',
            },
            {
              period: 'Semanas 3-6',
              label: '30 días',
              focus: 'Core Backend',
              activities: [
                'API principal, auth, RBAC.',
                'Modelo de datos y lógica de decisión.',
                'Logs y trazabilidad.',
              ],
              milestone: 'Backend + Decision Engine',
            },
            {
              period: 'Semanas 7-10',
              label: '60 días',
              focus: 'Frontend + Integraciones',
              activities: [
                'UI principal y onboarding.',
                'Integraciones externas (pagos, agendamiento, notificaciones).',
                'QA inicial sobre flujo completo.',
              ],
              milestone: 'Flujo principal completo',
            },
            {
              period: 'Semanas 11-12',
              label: '90 días',
              focus: 'Deploy + Cierre',
              activities: [
                'Optimización de infraestructura.',
                'Auditoría de seguridad y reglas críticas.',
                'Deploy final y documentación.',
              ],
              milestone: 'Producto en producción',
            },
          ];

    const team =
      p.team && p.team.length
        ? p.team
        : [
            {
              name: 'Carlos Lazo',
              email: 'carlos@niuro.io',
              role: 'Implementador Principal',
              responsibilities:
                'Ingeniero senior responsable de la construcción del código: Backend, Web Apps, integraciones ML/IA e infraestructura. Lidera la ejecución técnica del sprint.',
              participation: 'Core Tech',
              participationNote: 'Dedicado al desarrollo',
            },
            {
              name: 'David Contreras',
              email: 'david@niuro.io',
              role: 'Tech Lead Interno',
              responsibilities:
                'Soporte técnico y revisión de arquitectura end-to-end. Desbloquea dependencias complejas, audita la calidad del código y asegura mejores prácticas de seguridad e infraestructura.',
              participation: 'Soporte y QA',
              participationNote: 'Acompañamiento técnico',
            },
            {
              name: 'Tomás Ffrench-Davis',
              email: 'tomas@niuro.io',
              role: 'Key Account Manager',
              responsibilities:
                'Managing Director México. Punto de contacto principal día a día para el equipo del cliente. Asegura cumplimiento de tiempos, hitos de pago y fluidez en la comunicación.',
              participation: 'Gestión / KAM',
              participationNote: 'Coordinación de negocio',
            },
          ];

    const risks =
      p.risks && p.risks.length === 4
        ? p.risks
        : [
            {
              icon: '⤨',
              title: 'Cambios drásticos de alcance',
              body: 'Mitigación: el modelo Sprint protege fechas y entregables. Si el alcance requiere crecer sustancialmente a mitad del proyecto, documentamos el nuevo requerimiento y extendemos el sprint de manera formal y transparente.',
            },
            {
              icon: '⤢',
              title: 'Dependencias técnicas externas',
              body: 'Mitigación: realizamos pruebas de integración con servicios externos del cliente en las primeras 2 semanas para identificar bloqueos técnicos tempranos y ajustar la arquitectura a tiempo.',
            },
            {
              icon: '◴',
              title: 'Retrasos en accesos (Onboarding)',
              body: 'Mitigación: previo al arranque, el KAM coordina el checklist de onboarding para obtener accesos a infraestructura, repositorios y documentación, garantizando arranque efectivo el día uno.',
            },
            {
              icon: '◯',
              title: 'Alineación con el negocio',
              body: 'Mitigación: el KAM mantiene la perspectiva estratégica para asegurar que las decisiones técnicas resuelvan problemas reales del cliente, evitando la sobre-ingeniería.',
            },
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
          <ul>${dataPoints.map((d) => `<li>${d}</li>`).join('')}</ul>
          <div style="margin: 10px 0 0 0">
            <div class="data-title">Inicio del Sprint:</div>
            <p style="font-size:9px;margin:0;">Arranque formal el <strong>${startDate}</strong>. Contrato por ${duration}.</p>
          </div>
        </div>
        <div class="badges">${badges.map((b) => badge(b.icon, b.text)).join('')}</div>
        <div class="highlight-text">${highlightInvest}</div>
      </div>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.objective}</div>
        1. Objetivo y enfoque del servicio
      </div>
      <div class="grid-2">
        ${objectiveCards
          .map(
            (c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('objective', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
            ${c.pill ? `<span class="tag-pill">${c.pill}</span>` : ''}
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.scope}</div>
        2. Alcance del sprint
      </div>
      <div class="grid-2">
        ${scopeCards
          .map(
            (c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('scope', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.govern}</div>
        3. Forma de trabajo y gobernanza
      </div>
      <div class="grid-2">
        ${govCards
          .map(
            (c, i) => `
          <div class="card">
            <div class="card-header">
              <div class="card-icon">${iconFor('governance', i)}</div>
              <h3>${c.title}</h3>
            </div>
            <p>${c.body}</p>
            ${c.pill ? `<span class="tag-pill">${c.pill}</span>` : ''}
          </div>
        `
          )
          .join('')}
      </div>
    </div>

    <div class="page">
      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.roadmap}</div>
        Roadmap de Ejecución del Sprint
      </div>
      <table>
        <thead><tr><th style="width:15%">Tramo</th><th style="width:20%">Enfoque</th><th style="width:45%">Actividades clave</th><th style="width:20%">Entregables</th></tr></thead>
        <tbody>
          ${roadmap
            .map(
              (r) => `
            <tr>
              <td><div class="bold">${r.period}</div><div class="text-xs text-muted">${r.label}</div></td>
              <td>${r.focus}</td>
              <td><ul>${r.activities.map((a) => `<li>${a}</li>`).join('')}</ul></td>
              <td><div class="tag-pill">${r.milestone}</div></td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>

      <div class="section-title">
        <div class="section-icon-box">${SECTION_ICONS.team}</div>
        Equipo del Sprint
      </div>
      <table>
        <thead><tr><th style="width:25%">Rol / Perfil</th><th style="width:55%">Responsabilidades</th><th style="width:20%">Participación</th></tr></thead>
        <tbody>
          ${team
            .map(
              (t) => `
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
          `
            )
            .join('')}
        </tbody>
      </table>

      <div class="pricing-box">
        <div>
          <div class="pricing-text" style="color:#4f46e5;font-size:12px;margin-bottom:4px">Inversión Total del Sprint</div>
          <div style="font-size:10px;color:#6b7280">${p.deliverablesShort || P + ' (entregables incluidos)'}</div>
          <div style="font-size:9px;color:#9ca3af;margin-top:2px">
            Pagos por hitos: ${milestones
              .map((m) => {
                const dt = m.date ? window.formatDateES(m.date) : P;
                const amt = m.amount ? fmtAmount(m.amount, currency) : P;
                return `${dt} (${amt})`;
              })
              .join(' · ')}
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
        ${risks
          .map(
            (r) => `
          <div class="card special-card">
            <div class="card-header">
              <div class="card-icon">${r.icon}</div>
              <h3>${r.title}</h3>
            </div>
            <p>${r.body}</p>
          </div>
        `
          )
          .join('')}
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
            <td><ul>${milestones.map((m) => `<li>${m.date ? window.formatDateES(m.date) : P}: ${m.amount ? fmtAmount(m.amount, currency) : P} (${m.note}).</li>`).join('')}</ul></td>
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
    const css = window.NIURO_PROPOSAL_CSS || '';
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

    if (!client.name)
      items.push({
        kind: 'pending',
        text: 'Falta el <strong>nombre del cliente</strong> — sin esto el título y badges quedan vacíos.',
        refineInstruction:
          'El nombre del cliente falta. Si lo encontrás en el contexto, complétalo.',
      });
    if (!client.industry)
      items.push({
        kind: 'pending',
        text: 'Falta la <strong>industria</strong> — aparece en badges y contexto.',
        refineInstruction:
          'La industria del cliente falta. Si podés inferirla del contexto, complétala en el contextParagraph y dataPoints.',
      });
    if (!client.country)
      items.push({
        kind: 'pending',
        text: 'Falta el <strong>país</strong> del cliente.',
        refineInstruction: 'El país del cliente falta. Si aparece en algún contexto, complétalo.',
      });
    if (!p.summary)
      items.push({
        kind: 'pending',
        text: 'Resumen ejecutivo del blue-box <strong>sin generar</strong>.',
        refineInstruction:
          'El resumen ejecutivo está vacío. Escribe uno de 110-150 palabras con los datos disponibles del cliente.',
      });
    if (!p.context || !p.context.paragraph)
      items.push({
        kind: 'pending',
        text: 'Contexto del Cliente <strong>vacío</strong> — bloque clave de la página 1.',
        refineInstruction:
          'El párrafo de contexto del cliente está vacío. Escribe uno de 40-55 palabras con los datos disponibles.',
      });
    if (!p.context || !p.context.dataPoints || p.context.dataPoints.length < 4)
      items.push({
        kind: 'review',
        text: 'Bullets de <strong>datos clave</strong>: revisa que cubran industria, stack, retos y stakeholders.',
        refineInstruction:
          'Completa los bullets de datos clave para que cubran: industria, stack técnico, retos principales, urgencia y stakeholders.',
      });

    if (p.mode === 'staff-aug') {
      if (!p.role)
        items.push({
          kind: 'pending',
          text: 'Falta el <strong>rol/perfil</strong> a contratar.',
          refineInstruction:
            'El rol a contratar falta. Si hay información en el contexto o cards, infiere el rol y stack.',
        });
      if (!pricing.monthlyMin)
        items.push({
          kind: 'pending',
          text: 'Falta el <strong>presupuesto mensual</strong> (costo empresa).',
          refineInstruction: null,
        });
      if (pricing.monthlyMin && !pricing.monthlyMax)
        items.push({
          kind: 'review',
          text: 'Solo definiste el monto mínimo. ¿Quieres dar un <strong>rango</strong> (min–max) para ampliar pool de perfiles?',
          refineInstruction: null,
        });
      // Checklist Carlos Waech (19 May 2026) — staff-aug específico
      items.push({
        kind: 'review',
        text: 'Summary empieza con <strong>"Entendemos que [cliente]..."</strong>',
        refineInstruction:
          'Reescribe el summary para que empiece con "Entendemos que [cliente]..." y mencione el filtro <4% de Niuro en las primeras 2 frases.',
      });
      items.push({
        kind: 'review',
        text: 'Filtro de Niuro (<strong>&lt; 4% pasan</strong>) aparece en los primeros 2 bloques.',
        refineInstruction:
          'Agrega en el summary o en una de las primeras cards la frase "menos del 4% de los perfiles pasan el proceso de validación de Niuro".',
      });
      items.push({
        kind: 'review',
        text: 'NO hay menciones de <strong>"30/60/90 días"</strong> como marco de valor en cards ni roadmap.',
        refineInstruction:
          'Reemplaza cualquier mención de 30/60/90 días en titles, focus o activities. Usa "Arranque", "Primeras entregas", "Integración plena", "Autonomía" como tramos.',
      });
      items.push({
        kind: 'review',
        text: 'NO aparecen <strong>"outsourcing"</strong>, <strong>"reclutamiento"</strong> ni <strong>"staff augmentation"</strong> como opening del summary.',
        refineInstruction:
          'Quita "outsourcing", "reclutamiento", "reclutador" y elimina "staff augmentation" si aparece como concepto de apertura. Sustituye por "plataforma de ingeniería de alta exigencia" o "perfil validado".',
      });
      items.push({
        kind: 'review',
        text: '<strong>Cláusula de absorción</strong>: si aplica, texto canónico completo (6 meses · 30 días aviso · 17% pago único · pago antes de transición). Si NO aplica, no debe estar en la propuesta.',
      });
      items.push({
        kind: 'review',
        text: 'Presencialidad / modalidad: explícitamente especificada (full-time dedicado, remoto desde LATAM, etc.).',
      });
    } else {
      if (!pricing.total)
        items.push({
          kind: 'pending',
          text: 'Falta el <strong>precio total</strong> del sprint.',
          refineInstruction: null,
        });
      if (!pricing.startDate)
        items.push({
          kind: 'pending',
          text: 'Falta la <strong>fecha de inicio</strong> oficial del sprint.',
          refineInstruction: null,
        });
      if (!pricing.milestones || !pricing.milestones.some((m) => m.date && m.amount)) {
        items.push({
          kind: 'pending',
          text: '<strong>Hitos de pago</strong> sin fechas o montos confirmados.',
          refineInstruction: null,
        });
      } else if (pricing.milestones.length < 3) {
        items.push({
          kind: 'review',
          text:
            'Solo hay ' +
            pricing.milestones.length +
            ' hito(s) de pago. El estándar es 4 (20% setup + 3 cuotas).',
        });
      }
      if (!p.duration)
        items.push({
          kind: 'pending',
          text: 'Falta la <strong>duración</strong> del sprint (en meses).',
          refineInstruction:
            'La duración del sprint falta. Si hay referencia en el contexto, complétala en los campos de roadmap.',
        });
      items.push({
        kind: 'review',
        text: 'Confirma que el NDA con representante legal del cliente está coordinado <strong>antes del inicio</strong>.',
      });
      items.push({
        kind: 'review',
        text: 'Razón social, RUT y representante legal del cliente: revisa que sean los oficiales.',
      });
    }

    items.push({
      kind: 'review',
      text: 'Voz Niuro: NO aparecen <strong>palabras prohibidas</strong> (robusto, transformador, potenciar, fundamental, panorama, crucial, sinergias, leverage, empower, seamless, adicionalmente, outsourcing, guion largo —).',
      refineInstruction:
        'Revisa toda la propuesta y reemplaza cualquier palabra prohibida (robusto, transformador, potenciar, fundamental, panorama, crucial, seamless, sinergias, leverage, empower, adicionalmente, outsourcing, reclutamiento, reclutador, guion largo) por alternativas en voz Niuro.',
    });
    items.push({
      kind: 'review',
      text: 'Tono: la propuesta debe sentirse <strong>founder a founder</strong>, no consultora corporativa.',
      refineInstruction:
        'Ajusta el tono de la propuesta para que sea más directo, cercano y founder a founder. Elimina cualquier lenguaje corporativo.',
    });
    items.push({
      kind: 'review',
      text: 'Cards: máximo <strong>32 palabras y 2 frases</strong> por descripción — recorta si exceden.',
      refineInstruction:
        'Recorta las cards que excedan 32 palabras o 2 frases. Mantén la información clave pero compacta.',
    });
    items.push({
      kind: 'review',
      text: '<strong>Coffee Test</strong>: ¿lo mostrarías en una reunión con el CEO del cliente sin editar nada?',
    });
    items.push({
      kind: 'review',
      text: 'PDF descargado y revisado (no solo el preview del browser). Pricing en primera página. Logos cliente izquierda / Niuro derecha.',
    });
    items.push({
      kind: 'ok',
      text: 'CSS de impresión OK — `break-inside: avoid` aplicado en tablas, blue-box, pricing-box.',
    });
    items.push({
      kind: 'ok',
      text: 'Templates embebidos desde el design system — no dependes de adjuntos externos.',
    });

    return items;
  }

  window.NiuroTemplates = {
    renderDocument,
    renderDocumentStandalone,
    generateChecklist,
  };
})();
