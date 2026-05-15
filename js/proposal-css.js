/* Auto-generated from styles/proposal-template.css.
   Edit the CSS file then regenerate this. */
window.NIURO_PROPOSAL_CSS = `/* ============================================================
   Niuro Proposal Template — v4 Editorial
   Navy primary, Gold accent, Cobalt secondary, Warm parchment surfaces.
   Built to print to PDF cleanly via Cmd+P on Chrome.
   ============================================================ */
:root {
  --navy:         #050F41;
  --navy-2:       #0B1B5E;
  --navy-ink:     #0A1654;
  --gold:         #FFD166;
  --gold-soft:    #FFE7A6;
  --gold-bg:      #FFF6E0;
  --gold-deep:    #B8870E;
  --cobalt:       #3B5FE5;
  --cobalt-bg:    #EEF0FB;
  --cobalt-bord:  #D7DEF7;
  --cobalt-deep:  #1F3FC7;

  --warm-white:   #FAF9F5;
  --parchment:    #F5F0E8;
  --parchment-2:  #EFE9DD;
  --cream:        #FFFDF5;
  --paper:        #FFFFFF;

  --bord-soft:    #EAE6D8;
  --bord-med:     #D4D1C4;
  --bord-hair:    #F0EDE2;

  --ink-1:        #050F41;
  --ink-2:        #3F4868;
  --ink-3:        #6B7280;
  --ink-muted:    #94989F;

  --warn-bg:      #FDF2EE;
  --warn-bord:    #F0CBB8;
  --warn-ink:     #B23A1A;
  --warn-deep:    #8C2A11;

  --green:        #16A34A;
  --green-bg:     #E8F6EE;

  --primary:      var(--navy);
  --secondary:    var(--ink-2);
  --background:   var(--warm-white);
  --surface:      var(--parchment);
  --border:       var(--bord-soft);
  --text-main:    var(--ink-1);
  --text-muted:   var(--ink-3);

  --font-body:    'Inter', system-ui, -apple-system, sans-serif;
  --font-head:    'Host Grotesk', 'Inter', sans-serif;
  --font-display: 'Fraunces', 'Host Grotesk', Georgia, serif;
  --font-mono:    'JetBrains Mono', ui-monospace, 'SF Mono', Menlo, monospace;
}

* { box-sizing: border-box; }

html { background: var(--warm-white); }
body {
  font-family: var(--font-body);
  max-width: 880px;
  margin: 0 auto;
  padding: 36px 28px 60px;
  color: var(--text-main);
  background-color: var(--warm-white);
  font-size: 11.5px;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

h1, h2, h3, h4, h5, h6 {
  color: var(--ink-1);
  margin: 0;
  line-height: 1.18;
  font-family: var(--font-head);
  letter-spacing: -0.012em;
  font-weight: 700;
}

p { margin: 0; }

/* ============================================================
   PAGE — warm paper card with gold accent
   ============================================================ */
.page {
  position: relative;
  min-height: 1040px;
  margin-bottom: 36px;
  padding: 44px 48px 60px;
  page-break-after: always;
  background-color: var(--paper);
  border: 1px solid var(--bord-soft);
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 0 rgba(5, 15, 65, 0.03), 0 12px 32px -20px rgba(5, 15, 65, 0.18);
}
.page::before {
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 4px;
  background: linear-gradient(90deg, var(--gold) 0%, var(--gold-soft) 50%, var(--gold) 100%);
  z-index: 2;
}
.page::after {
  /* page footer band */
  content: 'NIURO · PROPUESTA COMERCIAL';
  position: absolute;
  bottom: 18px; left: 48px; right: 48px;
  font-family: var(--font-mono);
  font-size: 9px;
  letter-spacing: 0.14em;
  color: var(--ink-muted);
  text-transform: uppercase;
  border-top: 1px solid var(--bord-hair);
  padding-top: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.page[data-page]::after {
  content: 'NIURO · PROPUESTA COMERCIAL · ' attr(data-client) attr(data-page);
}
.page:last-child { page-break-after: auto; }

/* ============================================================
   PRINT — A4 EXACTO, 4 hojas garantizadas, contenido apretado
   ============================================================ */
@page {
  size: A4;
  margin: 0;
}

@media print {
  html, body {
    background-color: white;
    padding: 0; margin: 0;
    max-width: none;
    font-size: 9px;
    line-height: 1.4;
  }
  .page {
    page-break-after: always;
    page-break-inside: avoid;
    break-inside: avoid;
    break-after: page;
    margin: 0 0 0 0;
    padding: 10mm 12mm 12mm;
    border: none;
    border-radius: 0;
    min-height: 0;
    /* CONSERVADOR: 260mm para tolerar cualquier margen de printer driver
       o configuración default del print dialog del usuario. */
    height: 260mm;
    max-height: 260mm;
    box-shadow: none;
    overflow: hidden;
    box-sizing: border-box;
  }
  .page::before { display: block; height: 3px; }
  .page::after {
    left: 14mm; right: 14mm; bottom: 6mm;
    font-size: 7.5px;
    padding-top: 6px;
  }
  .page:last-child { page-break-after: auto; break-after: auto; }

  /* Compactar TODO en print para que quepa */
  .header { margin-bottom: 14px; padding-bottom: 10px; }
  .doc-title { margin-bottom: 16px; }
  .doc-title h1 { font-size: 22px; }
  .doc-title .eyebrow { font-size: 8.5px; margin-bottom: 6px; }
  .doc-title .sub { font-size: 11px; }
  .blue-box { padding: 14px 16px 12px; margin-bottom: 14px; }
  .blue-box-header { font-size: 8px; margin-bottom: 8px; }
  .summary-text { font-size: 11.5px; line-height: 1.4; margin-bottom: 10px; }
  .context-box { padding: 10px 12px; margin: 10px 0 6px; }
  .context-box-title { font-size: 8.5px; margin-bottom: 8px; }
  .context-box p { font-size: 9.5px; line-height: 1.5; margin-bottom: 8px; }
  .context-box ul li { font-size: 8.5px; margin-bottom: 3px; line-height: 1.45; padding-left: 14px; }
  .badges { gap: 4px; margin-top: 10px; }
  .badge { font-size: 8.5px; padding: 3px 8px 3px 7px; }
  .highlight-text { font-size: 10.5px; padding: 6px 10px 6px 8px; margin-top: 10px; }
  .highlight-text::before { width: 16px; height: 16px; font-size: 8.5px; }
  /* Con 5 páginas hay más holgura — relajamos compresión para mejor legibilidad */
  .section-title { font-size: 14px; margin: 14px 0 10px; padding-bottom: 8px; gap: 10px; }
  .section-title:first-child { margin-top: 0; }
  .section-icon-box { width: 26px; height: 26px; border-radius: 7px; }
  .section-icon-box svg { width: 13px; height: 13px; }
  .grid-2 { gap: 10px; margin-bottom: 12px; }
  .card { padding: 12px 14px; border-radius: 9px; }
  .card-header { gap: 10px; margin-bottom: 6px; align-items: center; }
  .card-icon { width: 28px; height: 28px; border-radius: 7px; }
  .card-icon svg { width: 14px; height: 14px; }
  .card h3 { font-size: 11px; line-height: 1.25; margin: 2px 0 0; }
  .card p { font-size: 9.5px; line-height: 1.5; margin: 5px 0 5px; }
  .tag-pill { font-size: 8px; padding: 2px 7px; margin-top: 4px; letter-spacing: 0.08em; }
  .special-card { padding: 14px 16px; margin-top: 10px; border-radius: 10px; }
  .special-card h3 { font-size: 11px; }
  .special-card p { font-size: 9.5px; line-height: 1.5; margin-top: 6px; }
  table { font-size: 9.5px; margin-bottom: 12px; border-radius: 9px; }
  th { padding: 9px 11px; font-size: 8.5px; }
  td { padding: 9px 11px; line-height: 1.5; }
  ul { padding-left: 14px; }
  li { font-size: 9px; line-height: 1.45; margin-bottom: 3px; }
  .pricing-box { padding: 16px 20px; margin: 14px 0; border-radius: 10px; }
  .pricing-box .pricing-text { font-size: 9.5px; margin-bottom: 4px; }
  .pricing-box .pricing-price { font-size: 22px; }
  .pricing-box .pricing-price > div:first-child { font-size: 22px; }
  .pricing-box .pricing-price > div:last-child { font-size: 9.5px; margin-top: 3px; }
  .pricing-box::after { width: 20px; height: 20px; top: 12px; right: 14px; }
  .disclaimer { padding: 12px 14px; font-size: 9.5px; line-height: 1.5; margin-top: 14px; }
  .disclaimer p { font-size: 9.5px; }
  .pending { font-size: 0.92em; padding: 0 6px; }
  /* Blue-box context box: legible */
  .blue-box .context-box ul li { font-size: 9.5px; margin-bottom: 4px; padding-left: 14px; line-height: 1.5; }
  .blue-box .context-box p { font-size: 10.5px; line-height: 1.55; margin-bottom: 10px; }
  .blue-box .summary-text { font-size: 13px; line-height: 1.5; margin-bottom: 12px; }
}

/* ============================================================
   HEADER — client + Niuro logos
   ============================================================ */
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 36px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--bord-hair);
}
.logo-client {
  display: flex; align-items: center;
  height: 56px;
  font-weight: 700;
  color: var(--navy);
  font-size: 18px;
}
.logo-client img {
  height: 52px; width: auto;
  object-fit: contain;
}
.logo-client .placeholder {
  height: 44px;
  padding: 0 16px;
  border: 1px solid var(--bord-soft);
  border-radius: 6px;
  display: flex; align-items: center;
  font-size: 13px;
  font-weight: 700;
  color: var(--navy);
  background: var(--parchment);
  font-family: var(--font-display);
  letter-spacing: -0.02em;
  font-style: italic;
}
.logo-niuro {
  height: 46px;
  object-fit: contain;
}

/* ============================================================
   DOC TITLE — editorial hero
   ============================================================ */
.doc-title {
  margin-bottom: 28px;
  text-align: left;
}
.doc-title .eyebrow {
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--cobalt);
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.doc-title .eyebrow::before {
  content: '';
  width: 28px; height: 1px;
  background: var(--cobalt);
  display: inline-block;
}
.doc-title h1 {
  font-family: var(--font-display);
  font-weight: 500;
  font-size: 30px;
  line-height: 1.08;
  letter-spacing: -0.025em;
  color: var(--navy);
  margin-bottom: 8px;
  font-variation-settings: 'opsz' 96, 'SOFT' 50, 'WONK' 0;
}
.doc-title h1 em {
  font-style: italic;
  font-weight: 400;
  color: var(--cobalt);
  font-variation-settings: 'opsz' 96, 'SOFT' 100, 'WONK' 1;
}
.doc-title .sub {
  font-family: var(--font-head);
  font-size: 13px;
  font-weight: 500;
  color: var(--ink-2);
  letter-spacing: -0.005em;
}
.doc-title .date {
  display: none; /* date moved into eyebrow */
}

/* ============================================================
   BLUE-BOX (executive summary) — editorial pull quote
   ============================================================ */
/* Blue-box: navy con letras blancas (gold accent stays) */
.blue-box {
  background:
    radial-gradient(circle at 100% 0%, rgba(255, 209, 102, 0.14), transparent 45%),
    radial-gradient(circle at 0% 100%, rgba(59, 95, 229, 0.18), transparent 50%),
    linear-gradient(135deg, var(--navy) 0%, var(--navy-2) 100%);
  border-radius: 12px;
  padding: 24px 26px 22px;
  margin-bottom: 28px;
  border: 1px solid rgba(255, 209, 102, 0.15);
  position: relative;
  overflow: hidden;
  color: var(--warm-white);
}
.blue-box::before {
  content: '';
  position: absolute;
  top: 0; left: 0; bottom: 0;
  width: 4px;
  background: linear-gradient(180deg, var(--gold) 0%, var(--gold-deep) 100%);
}
.blue-box-header {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 14px;
  color: rgba(250, 249, 245, 0.65);
  font-size: 9.5px;
  font-family: var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.14em;
  font-weight: 600;
}
.blue-box-header > span:first-child {
  color: var(--gold);
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.blue-box-header > span:first-child::before {
  content: '';
  width: 6px; height: 6px;
  border-radius: 50%;
  background: var(--gold);
  box-shadow: 0 0 0 3px rgba(255, 209, 102, 0.2);
}
.summary-text {
  font-family: var(--font-display);
  font-size: 14.5px;
  line-height: 1.55;
  color: var(--warm-white);
  margin-bottom: 18px;
  font-weight: 400;
  letter-spacing: -0.005em;
  font-variation-settings: 'opsz' 24, 'SOFT' 50;
}
.summary-text strong {
  font-weight: 700;
  color: var(--gold);
  font-family: var(--font-head);
  letter-spacing: -0.005em;
}

.context-box {
  background-color: rgba(250, 249, 245, 0.08);
  border-radius: 10px;
  padding: 16px 18px 14px;
  margin: 16px 0 8px;
  border: 1px solid rgba(255, 209, 102, 0.18);
  backdrop-filter: blur(6px);
}
.context-box-title {
  font-size: 9.5px; font-weight: 700;
  color: var(--gold); margin-bottom: 12px;
  display: flex; align-items: center; gap: 8px;
  font-family: var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.14em;
}
.context-box-title span:first-child {
  width: 18px; height: 18px;
  border-radius: 50%;
  background: var(--gold);
  color: var(--navy);
  display: inline-flex; align-items: center; justify-content: center;
  font-size: 10px;
  font-family: var(--font-head);
  font-weight: 700;
}
.context-box p {
  font-size: 11px;
  color: rgba(250, 249, 245, 0.92);
  margin: 0 0 14px;
  line-height: 1.6;
}
.context-box p strong { color: var(--warm-white); font-weight: 700; }
.context-box .data-title {
  font-size: 9.5px;
  font-weight: 700;
  margin-bottom: 8px;
  color: var(--gold);
  font-family: var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.14em;
}
.context-box ul {
  margin: 0;
  padding-left: 0;
  list-style: none;
}
.context-box ul li {
  font-size: 10.5px;
  color: rgba(250, 249, 245, 0.88);
  margin-bottom: 6px;
  line-height: 1.55;
  padding-left: 18px;
  position: relative;
}
.context-box ul li::before {
  content: '';
  position: absolute;
  left: 4px; top: 8px;
  width: 4px; height: 4px;
  background: var(--gold);
  border-radius: 50%;
}

/* ============================================================
   BADGES — colour-coded by index (industry / mode / role / country / etc.)
   ============================================================ */
/* Badges sobre fondo navy del blue-box: tonos translucidos sobre dark */
.badges {
  display: flex; flex-wrap: wrap; gap: 6px;
  margin-top: 16px; margin-bottom: 0;
}
.badge {
  background-color: rgba(250, 249, 245, 0.1);
  border: 1px solid rgba(255, 209, 102, 0.25);
  border-radius: 999px;
  padding: 5px 11px 5px 9px;
  font-size: 10px;
  font-weight: 600;
  color: var(--warm-white);
  display: inline-flex; align-items: center; gap: 6px;
  font-family: var(--font-body);
  letter-spacing: -0.005em;
  backdrop-filter: blur(4px);
}
.badge .ico {
  color: var(--gold);
  font-size: 11px;
  font-weight: 700;
  line-height: 1;
}
.badge:nth-child(2) { background: rgba(255, 209, 102, 0.18); border-color: var(--gold-soft); }
.badge:nth-child(6) { background: rgba(22, 163, 74, 0.18); border-color: rgba(22, 163, 74, 0.4); }
.badge:nth-child(6) .ico { color: #5BE08F; }

/* ============================================================
   HIGHLIGHT (pricing teaser inside blue-box)
   ============================================================ */
.highlight-text {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
  color: var(--navy);
  margin-top: 18px;
  font-size: 12.5px;
  font-family: var(--font-head);
  letter-spacing: -0.01em;
  background: var(--gold);
  padding: 9px 14px 9px 11px;
  border-radius: 999px;
  border: 1px solid var(--gold-deep);
  box-shadow: 0 4px 12px -4px rgba(0, 0, 0, 0.25);
}
.highlight-text::before {
  content: '$';
  display: inline-flex;
  align-items: center; justify-content: center;
  width: 20px; height: 20px;
  background: var(--navy);
  color: var(--gold);
  border-radius: 50%;
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
}

/* ============================================================
   SECTION TITLE — magazine numbered headers
   ============================================================ */
.section-title {
  font-size: 18px;
  font-weight: 600;
  margin: 36px 0 18px 0;
  display: flex; align-items: center; gap: 14px;
  color: var(--navy);
  font-family: var(--font-display);
  letter-spacing: -0.018em;
  font-variation-settings: 'opsz' 36, 'SOFT' 50;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--bord-hair);
}
.section-title:first-child { margin-top: 0; }
.section-icon-box {
  width: 34px; height: 34px;
  background-color: var(--navy);
  border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  color: var(--gold);
  flex-shrink: 0;
}
.section-icon-box svg { width: 17px; height: 17px; }

/* ============================================================
   CARDS
   ============================================================ */
.grid-2 {
  display: grid; grid-template-columns: 1fr 1fr; gap: 14px;
  margin-bottom: 16px; align-items: stretch;
}

.card {
  border: 1px solid var(--bord-soft);
  border-radius: 12px;
  padding: 18px;
  background-color: var(--paper);
  display: flex; flex-direction: column;
  position: relative;
  transition: none;
}
.card-header {
  display: flex; align-items: flex-start; gap: 12px;
  margin-bottom: 10px;
}
.card-icon {
  background-color: var(--gold-bg);
  width: 36px; height: 36px;
  border-radius: 10px;
  display: flex; align-items: center; justify-content: center;
  color: var(--navy);
  flex-shrink: 0;
  border: 1px solid var(--gold-soft);
}
.card-icon svg { width: 18px; height: 18px; display: block; }
/* Risk cards: icon coral en lugar de gold */
.special-risk .card-icon,
.special-card .card-icon {
  background-color: rgba(178, 58, 26, 0.1);
  color: var(--warn-ink);
  border-color: var(--warn-bord);
}
.card h3 {
  font-size: 12.5px;
  font-weight: 700;
  margin: 4px 0 0;
  line-height: 1.3;
  color: var(--navy);
  font-family: var(--font-head);
  letter-spacing: -0.01em;
}
.card p {
  font-size: 11px;
  color: var(--ink-2);
  margin: 8px 0 10px;
  line-height: 1.6;
  flex-grow: 1;
}

.tag-pill {
  display: inline-block;
  background-color: var(--paper);
  padding: 3px 9px;
  border-radius: 4px;
  font-size: 9px;
  font-weight: 700;
  color: var(--cobalt-deep);
  margin-right: 4px;
  margin-top: 4px;
  align-self: flex-start;
  border: 1px solid var(--cobalt-bord);
  font-family: var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

/* Risk cards (warm coral) */
.special-card {
  background-color: var(--warn-bg);
  border: 1px solid var(--warn-bord);
  border-radius: 12px;
  padding: 18px 20px;
  margin-top: 12px;
}
.special-card h3 { font-size: 12.5px; font-weight: 700; margin: 4px 0 0; line-height: 1.3; color: var(--warn-deep); font-family: var(--font-head); letter-spacing: -0.01em; }
.special-card p { font-size: 11px; color: var(--ink-2); margin: 8px 0 0; line-height: 1.6; }
.special-card .card-icon {
  background-color: rgba(178, 58, 26, 0.12);
  color: var(--warn-ink);
  border-color: var(--warn-bord);
}

/* ============================================================
   TABLES
   ============================================================ */
table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  margin-bottom: 16px;
  border: 1px solid var(--bord-soft);
  border-radius: 12px;
  overflow: hidden;
  font-size: 10.5px;
  background-color: var(--paper);
}
th {
  background-color: var(--parchment);
  text-align: left;
  padding: 12px 14px;
  font-size: 9.5px;
  font-weight: 700;
  color: var(--navy);
  border-bottom: 1px solid var(--bord-med);
  font-family: var(--font-mono);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
td {
  padding: 12px 14px;
  border-bottom: 1px solid var(--bord-hair);
  vertical-align: top;
  color: var(--ink-2);
  background-color: var(--paper);
  line-height: 1.55;
}
tbody tr:nth-child(even) td { background-color: var(--cream); }
tr:last-child td { border-bottom: none; }
tr { break-inside: avoid; page-break-inside: avoid; }

ul { margin: 0; padding-left: 16px; list-style-type: disc; }
li { margin-bottom: 4px; font-size: 10.5px; line-height: 1.55; color: var(--ink-2); }
li::marker { color: var(--gold); }

/* ============================================================
   PRICING BOX — hero number, navy stage
   ============================================================ */
.pricing-box {
  break-inside: avoid; page-break-inside: avoid;
  background:
    radial-gradient(circle at 88% 18%, rgba(255, 209, 102, 0.4), transparent 50%),
    radial-gradient(circle at 8% 92%, rgba(59, 95, 229, 0.45), transparent 55%),
    linear-gradient(135deg, var(--navy) 0%, var(--navy-2) 100%);
  border-radius: 14px;
  padding: 28px 32px;
  margin: 22px 0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border: none;
  position: relative;
  overflow: hidden;
  color: var(--warm-white);
}
.pricing-box::after {
  content: '';
  position: absolute;
  top: 16px; right: 18px;
  width: 26px; height: 26px;
  background: var(--gold);
  border-radius: 50%;
  opacity: 0.85;
  box-shadow: 0 0 0 4px rgba(255, 209, 102, 0.15);
}
.pricing-box .pricing-text {
  font-size: 10px;
  color: var(--gold);
  font-weight: 700;
  font-family: var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.16em;
  margin-bottom: 6px;
}
.pricing-box > div:first-child > div:nth-child(2),
.pricing-box > div:first-child > div:nth-child(3) {
  color: rgba(250, 249, 245, 0.72) !important;
  font-size: 11px;
  font-family: var(--font-body);
  font-weight: 500;
  margin-top: 4px;
  max-width: 360px;
  line-height: 1.5;
}
.pricing-box .pricing-price {
  font-size: 28px;
  font-weight: 600;
  color: var(--warm-white) !important;
  text-align: right;
  font-family: var(--font-display);
  letter-spacing: -0.025em;
  line-height: 1.05;
  font-variation-settings: 'opsz' 96, 'SOFT' 30;
}
.pricing-box .pricing-price > div:first-child {
  font-size: 28px;
  color: var(--warm-white) !important;
  font-weight: 600;
}
.pricing-box .pricing-price > div:last-child {
  font-size: 11px;
  color: rgba(250, 249, 245, 0.7) !important;
  font-weight: 500;
  font-family: var(--font-mono);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  margin-top: 6px;
}

/* ============================================================
   DISCLAIMER
   ============================================================ */
.disclaimer {
  background-color: var(--parchment);
  border-radius: 10px;
  padding: 16px 20px;
  font-size: 10.5px;
  color: var(--ink-3);
  margin-top: 22px;
  text-align: left;
  line-height: 1.65;
  border: 1px solid var(--bord-soft);
}
.disclaimer p { margin: 0; font-size: 10.5px; }
.disclaimer strong { color: var(--navy); }

.bold { font-weight: 700; color: var(--navy); }
.text-xs { font-size: 9.5px; }
.text-muted { color: var(--ink-3); }
.mt-1 { margin-top: 4px; }

.page, .blue-box, .card, .special-card, .pricing-box, table {
  break-inside: avoid; page-break-inside: avoid;
}

/* Pending highlight — fields the user hasn't confirmed */
.pending {
  background: var(--gold-bg);
  color: var(--gold-deep);
  padding: 1px 7px;
  border-radius: 3px;
  font-weight: 600;
  font-size: 0.94em;
  border: 1px dashed var(--gold-soft);
  font-family: var(--font-mono);
}

strong { color: var(--navy); font-weight: 700; }

/* Blue-box es navy: TODOS los strong adentro deben ser legibles (gold o blanco).
   !important porque el navegador a veces ignora cascada con media print. */
.blue-box strong { color: var(--gold) !important; font-weight: 700; }
.blue-box .summary-text strong {
  color: var(--gold) !important;
  font-weight: 700;
  font-family: var(--font-head);
}
.blue-box .context-box p strong { color: var(--warm-white) !important; font-weight: 700; }
.blue-box .context-box ul li strong { color: var(--gold) !important; font-weight: 700; font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.04em; font-size: 0.92em; }
.blue-box .context-box-title strong { color: var(--gold) !important; }
`;
