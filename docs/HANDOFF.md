# Handoff context · Cotizador Niuro

Documento de contexto completo del proyecto. Diseñado para copiar/pegar en un chat nuevo y arrancar productivo en 2 minutos.

---

## 1. Qué es

**Cotizador Niuro v3.1** — app interna de Niuro Mexico para generar propuestas comerciales (Staff Augmentation o Sprint) a partir de transcripciones de reuniones, URLs de jobs o texto libre. Output: propuesta de 5 páginas A4, descargable como PDF, con voz Niuro y logos del cliente automáticos.

- **Owner**: Tomás Ffrench-Davis (MD Niuro Mexico) · `tomas@niuro.io`
- **Repo**: https://github.com/TommyNiuro/cotizador-niuro (privado)
- **Vercel project**: `prj_2qUyQ5XqBuBI13kBHGTGvCwYAMmt` · team `niuro-mexicos-projects`
- **Local path**: `/Users/enderys/Desktop/Claude Code/cotizador-niuro-deploy`
- **Idioma del usuario**: ESPAÑOL siempre. Es directo, perfeccionista, impaciente con loops.

---

## 2. Stack

| Capa | Tech |
|---|---|
| Frontend | React 18.3 + Babel-standalone (JSX en browser, NO build step) |
| Estilos | CSS vanilla + tokens en `tokens/` + `styles/platform.css` (sidebar) y `js/proposal-css.js` (proposal template inline) |
| Fonts | Fraunces (display serif), Host Grotesk, Inter, JetBrains Mono |
| Backend | Vercel serverless Node functions en `/api/` |
| LLM | **Groq** (Llama 3.3 70B Versatile + Llama 3.1 8B Instant para compresión) vía SDK `openai` apuntado al endpoint Groq |
| Logos cliente | Clearbit Logo API + upload manual fallback (drag&drop base64) |
| PDF | `window.print()` en pop-up con `fitScript` JS que aplica `zoom` adaptive |

**No hay**: build step, tests, TypeScript, framework SSR, DB.

---

## 3. Estructura

```
cotizador-niuro-deploy/
├── index.html             · entry, carga Babel + JSX modules en order
├── vercel.json            · headers cache-control + framework=null
├── package.json           · solo dep: openai@^4.77.0
├── api/
│   ├── _lib/              · helpers (llm, response, retry)
│   ├── full-generate.js   · ⭐ endpoint principal turbo: 1 call LLM → propuesta completa
│   ├── generate.js        · endpoint legacy paso-a-paso (chat iterativo)
│   ├── parse.js           · parser LLM de inputs del chat (nombre, URL, etc.)
│   ├── scrape.js          · scrape de URLs de jobs
│   └── client-logo.js     · Clearbit lookup con TLD por país (cl/mx/co)
├── js/
│   ├── app.jsx            · root, routing entre dashboard / builder / settings
│   ├── builder.jsx        · ⭐ builder principal: chat, preview iframe, turbo, PDF download
│   ├── components.jsx     · sidebar, NiuroMark, layout shell
│   ├── dashboard.jsx      · lista de propuestas
│   ├── mode-selector.jsx  · modal Staff Aug vs Sprint
│   ├── settings.jsx       · TBD
│   ├── templates.js       · ⭐ HTML renders Staff Aug + Sprint (logoBlockNiuro inline)
│   ├── proposal-css.js    · ⭐ CSS proposal template (screen + @media print)
│   ├── data.js            · seeds (LocalShop ejemplo)
│   └── api-client.js      · fetch wrappers
├── styles/
│   ├── platform.css       · sidebar Silicon Valley overhaul, layout shell
│   └── proposal-template.css · no usado en preview (proposal-css.js lo reemplaza)
├── assets/                · SVGs oficiales del brand kit
│   ├── isotipo-niuro.svg
│   ├── logo-niuro-negro.svg / blanco / navy / white
│   └── mark-gold / navy.svg
└── tokens/                · design tokens
```

---

## 4. Flujo del usuario

1. Sidebar `+ Nueva propuesta` (`N`) → modal Staff Aug | Sprint
2. Builder se abre con chat a la izquierda + preview iframe a la derecha
3. **Turbo mode**: usuario pega transcripción Granola/Gong → `POST /api/full-generate` → 1 call LLM → propuesta completa renderizada
4. **Iterative mode**: chat paso a paso (cliente, role, pricing, etc.) → `POST /api/generate` por turno
5. Preview se renderea via `renderDocumentStandalone()` en iframe srcdoc
6. Click `Descargar PDF` → abre pop-up con HTML standalone + `fitScript` → `window.print()` → user elige "Guardar como PDF"

---

## 5. Reglas de marca críticas

**Voz Niuro** (enforced en prompt + post-procesamiento `cleanVoice()` en `api/full-generate.js`):
- Founder-to-founder, directo, sin corporate-speak
- **Banned**: potenciar, robusto, sinergias, leverage, crucial, holístico, transformador, soluciones innovadoras, sin lugar a dudas, en resumen, seamless, adicionalmente, em-dash `—`
- Replacements automáticos: `potenciar→mejorar`, `robusto→sólido`, `sinergias→alineación`, `—→: o ,`

**Pricing**: detección rango vs único, SIEMPRE muestra "+ IVA"

**Colores brand**: navy `#050F41`, gold `#FFD166`, cobalt `#3B5FE5`

---

## 6. El loop del PDF (problema histórico, ya resuelto pero frágil)

Después de 8+ iteraciones el user quedó con esta arquitectura:

- **CSS print** (`js/proposal-css.js`): tamaños generosos (section-title 15px, card padding 14x16, p 10px). Sin `height` fija, sin `overflow:hidden`. `break-after: page` por `.page`.
- **Distribución 5 páginas** (`js/templates.js` `renderStaffAug`):
  1. Hero + blue-box
  2. Sección 1 Objetivo (4 cards) + Sección 2 Alcance (6 cards)
  3. Sección 3 Forma de trabajo (4 cards) + Roadmap (4 filas)
  4. Equipo (1 fila densa) + Riesgos (4 cards)
  5. Condiciones + Absorción + Disclaimer
- **fitScript en `js/builder.jsx:handleDownloadPDF`**: mide `scrollHeight` de cada `.page`; si > 1010px aplica `page.style.zoom = scale`. Force `breakAfter='avoid'` en última page para evitar hoja 6 vacía.
- **Server-side caps** (`api/full-generate.js`): `slice(0,2)` activities, `slice(0,4)` responsibilities, `trimWords` en summary/cards.

⚠️ **Bugs conocidos pendientes**:
- `zoom` no funciona en Firefox (necesita `transform: scale` fallback)
- Doble `setTimeout` antes de `window.print()` es race condition
- Pop-up bloqueado: `window.open` retorna `null` sin manejar

---

## 7. Estado actual y bloqueador

**Última deploy a prod**: `dc95fee` (commits del PDF).

🔴 **Bloqueador**: producción carga **página en blanco**. Causa = Vercel **SSO Protection / Deployment Protection** sirviendo HTML "Authentication Required" en lugar de los archivos JS. Babel intenta parsear HTML como JSX → falla silenciosa → blank.

**Fix pendiente** (requiere user, no Claude):
- Opción A: login a vercel.com con la cuenta correcta para refrescar cookie SSO
- Opción B: desactivar protección en https://vercel.com/niuro-mexicos-projects/cotizador-niuro/settings/deployment-protection

---

## 8. Decisiones técnicas a respetar

- **NO** introducir build step (Babel en browser fue elección consciente para velocidad de iteración)
- **NO** APIs pagas (Anthropic/OpenAI). Solo Groq free tier (12k TPM Llama 70B, 30k TPM Llama 8B)
- **NO** tocar prompt sin discutir — está afinado con few-shot LocalShop
- **NO** servir HTML legacy con cache > 0 (vercel.json fuerza no-store en /js/, /styles/, /tokens/, HTML)
- Asset cache 1 día está OK (commit cambió de immutable a 86400 para poder iterar logos)

---

## 9. Lo que el usuario quiere para la próxima iteración

Sugerencias prioritarias post-handoff (no pedidas aún pero anticipables):
1. **Desbloquear prod** (SSO) — paso 0
2. Reemplazar `zoom` por `transform: scale` para Firefox cross-browser
3. Logging de trims server-side (saber cuándo el LLM no respeta el prompt)
4. Rate limiting en `/api/full-generate` (cualquier visitor quema TPM)
5. Migrar a esbuild build step (latency real en preview por Babel runtime)
6. Tests para `cleanVoice`, `trimWords`, `fitPages`

---

## 10. Cómo trabajar con el user

- Responder **en español** siempre (memoria persistente)
- Si pide algo, **hacerlo end-to-end**: edit + commit + push, no preguntar
- Si reporta un bug repetido, no parchar — **arreglar de raíz** ("no quiero que arregles lo feo, si no que no vuelva a pasar")
- Mostrar verificación matemática cuando se trata del PDF (medir, no asumir)
- No usar emojis a menos que él los use
- Cuando pide auditoría, usar plan mode primero
- Tiene MCPs: Vercel, GitHub, Granola, Groq, Claude-in-Chrome, Preview, Stripe, ClickUp, Apollo, HubSpot, Supabase, Figma, etc.

---

## 11. Historial de commits relevantes

Últimos 25 commits que muestran la evolución del proyecto:

```
dc95fee fix(pdf): tamaños correctos + elimina hoja 6 vacía
5b7d246 fix(pdf): zoom adaptive antes de print · NUNCA MÁS se parte
27bfb0d fix(propuesta): auditoria crítica · 3 fixes que cierran el loop del PDF
b3e9ba1 feat(brand): logos oficiales SVG de Niuro inline
9aab2fd ux(sidebar): overhaul Silicon Valley · expert-mode polish
937e85b ui(sidebar): NiuroMark = logo oficial cerebro PCB hexagonal gold
c05d551 fix(cache): no-store en HTML+JS+CSS para que NUNCA se cachee versión vieja
75aed2f fix(ui): preview badge y altura iframe ajustados a 5 páginas
a84227b feat: upload manual de logo del cliente (drag&drop + click)
2bf35c0 fix(pdf): 5 páginas exactas · quitado pricing-box duplicado de página 4
3767a8d feat: logo Niuro oficial + búsqueda automática logo cliente (Clearbit)
6bca885 fix(pdf): bajar height del .page de 286mm → 260mm
a537881 fix(pdf): 5 páginas con holgura · contenido respirante en cada hoja
1ca53ec chore: force redeploy
97e0e27 fix(pdf): compresión print + reorganización · 4 páginas garantizadas
239c4b5 fix(pdf): comprimir más las cards en print para que caban 10 en página 2
7a2a613 fix(pdf): redistribuir 4 páginas + strongs visibles con !important
3831a64 fix(blue-box): strong invisibles porque global strong{navy} sobreescribía
7f4a848 fix: blue-box navy + 4 hojas A4 garantizadas en PDF
7d6c4fd ui(template): SVG icons (Lucide style) reemplazan glyphs ASCII raros
d6f5557 fix(template): pricing detecta rango vs único + IVA siempre forzado
54463aa fix(turbo): que NO vuelva a pasar el rate limit — compresión auto + retry
e2192e1 fix(turbo): respetar límite 12k TPM de Groq free tier + UX de error
d90e25f feat: botón Descargar PDF directo (one-click print to PDF)
3083c25 fix(quality): prompt full-generate con few-shot LocalShop benchmark
```

---

## 12. Comando para empezar un chat nuevo

> "Lee `/Users/enderys/Desktop/Claude Code/cotizador-niuro-deploy/README.md` y `docs/HANDOFF.md` además de los últimos 10 commits de git. El proyecto es Cotizador Niuro v3.1 — generador de propuestas comerciales con LLM. El bloqueador actual es página en blanco en prod por SSO Protection de Vercel. Habla en español."
