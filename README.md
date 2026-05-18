# Cotizador Niuro · v3.1

Cotizador interno de propuestas comerciales para [Niuro](https://niuro.io). Genera propuestas de **Staff Augmentation** y **Project Sprint** a partir de transcripciones de reuniones, URLs de jobs o texto libre. Output: documento editorial de 5 páginas A4, descargable como PDF, con voz Niuro y logos del cliente automáticos.

> Founder a founder, no consultora. Primera persona plural. Cero guion largo.

**Owner**: Tomás Ffrench-Davis (MD Niuro Mexico) · `tomas@niuro.io`
**Repo**: privado · `TommyNiuro/cotizador-niuro`
**Producción**: Vercel · team `niuro-mexicos-projects` · project `cotizador-niuro`

> 📖 Para arrancar un chat nuevo con todo el contexto del proyecto, ver [`docs/HANDOFF.md`](docs/HANDOFF.md).

---

## Qué hace

- **Dashboard** con todas las propuestas históricas, filtros por modo (Staff Aug / Sprint) y estado (borrador / enviada / firmada / perdida).
- **Builder con chat** que pregunta cliente, industria, país, rol, pricing, transcripción y notas. La propuesta se arma en vivo en el panel derecho.
- **Modo turbo**: pegas la transcripción de Granola/Gong → 1 llamada a Groq → propuesta completa generada en una pasada.
- **Generación con LLM** (Groq Llama 3.3 70B): lee la transcripción y genera contexto, cards de objetivo, scope, gobernanza, roadmap y riesgos respetando la voz Niuro.
- **Logos automáticos**: el logo del cliente se busca vía Clearbit con TLD por país (cl/mx/co). Fallback: upload manual drag&drop.
- **Plantilla editorial v4** print-ready: 5 páginas A4 exactas, con `zoom` adaptive JS antes de imprimir para garantizar que nada se corte.
- **Voz Niuro enforcement**: tabla de reemplazos server-side limpia palabras prohibidas antes de devolver el JSON al frontend.
- **Pricing**: detecta rango vs único, siempre muestra "+ IVA".
- **Ajustes**: plantillas embebidas, equipo, razones sociales, voz y tono, IA.

---

## Stack

| Capa | Tecnología |
|---|---|
| UI | React 18.3 (CDN) + Babel standalone (JSX en browser, sin build) |
| Estilos | CSS vanilla · tokens Niuro · `platform.css` (app) + `proposal-css.js` (template) |
| Tipografía | Fraunces · Host Grotesk · Inter · JetBrains Mono |
| LLM | **Groq** (Llama 3.3 70B Versatile + Llama 3.1 8B Instant para compresión) vía SDK `openai` apuntado al endpoint Groq |
| Logos cliente | Clearbit Logo API + upload manual base64 |
| Backend | Vercel serverless Node functions (`/api/`) |
| PDF | `window.print()` en pop-up con `fitScript` JS que aplica `zoom` adaptive |
| Hosting | Vercel · static site + serverless functions |
| Persistencia | `window` global in-memory (sin DB) |

Static site sin build step. Trade-off explícito: la conveniencia de cero-build supera el cost de Babel runtime hasta que llegue migración formal.

---

## Estructura

```
cotizador-niuro-deploy/
├── index.html              · entry, carga Babel + JSX modules en orden
├── vercel.json             · headers cache-control + framework=null
├── package.json            · solo dep: openai@^4.77.0
├── README.md               · este archivo
├── docs/
│   └── HANDOFF.md          · contexto completo para handoff a chat nuevo
├── api/
│   ├── _lib/               · helpers (llm, response, retry)
│   ├── full-generate.js    · ⭐ endpoint principal turbo: 1 call LLM → propuesta completa
│   ├── generate.js         · endpoint legacy paso-a-paso (chat iterativo)
│   ├── parse.js            · parser LLM de inputs del chat (nombre, URL, etc.)
│   ├── scrape.js           · scrape de URLs de jobs
│   └── client-logo.js      · Clearbit lookup con TLD por país
├── js/
│   ├── app.jsx             · root, routing entre dashboard / builder / settings
│   ├── builder.jsx         · ⭐ builder principal: chat, preview iframe, turbo, PDF download
│   ├── components.jsx      · sidebar Silicon Valley, NiuroMark, layout shell
│   ├── dashboard.jsx       · lista de propuestas
│   ├── mode-selector.jsx   · modal Staff Aug vs Sprint
│   ├── settings.jsx        · tabs ajustes
│   ├── templates.js        · ⭐ HTML renders Staff Aug + Sprint (logoBlockNiuro inline)
│   ├── proposal-css.js     · ⭐ CSS proposal template (screen + @media print)
│   ├── data.js             · seeds (LocalShop ejemplo)
│   └── api-client.js       · fetch wrappers
├── styles/
│   ├── platform.css        · sidebar Silicon Valley overhaul, layout shell
│   └── proposal-template.css · referencia (proposal-css.js es lo que se sirve)
├── assets/                 · SVGs oficiales del brand kit
│   ├── isotipo-niuro.svg
│   ├── logo-niuro-negro.svg / blanco / navy / white
│   └── mark-gold / navy.svg
└── tokens/                 · design tokens (colores, fuentes)
```

### Por qué `proposal-css.js` y `proposal-template.css` son lo mismo

`proposal-template.css` es la **fuente humana** del diseño de la plantilla. `proposal-css.js` es la versión **inlineada como string JS**, requerida porque el preview corre dentro de un `<iframe srcDoc>` con origen opaco que no puede resolver `<link>` relativos al padre. Si editas uno, sincroniza el otro.

---

## Correr local

Cero build. Necesitas un servidor estático (los `.jsx` no abren con `file://` por CORS).

```bash
# Opción 1: Python
python3 -m http.server 5173

# Opción 2: Node
npx serve -l 5173

# Opción 3: Vercel dev (incluye funciones /api)
vercel dev
```

Abre `http://localhost:5173`. Para usar las funciones `/api/` con Groq local, usa `vercel dev` y configura `GROQ_API_KEY` en `.env.local`.

---

## Variables de entorno

| Var | Uso | Dónde |
|---|---|---|
| `GROQ_API_KEY` | Llamadas a Llama 3.3 70B + 3.1 8B | `api/_lib/llm.js`, `api/full-generate.js`, `api/parse.js`, `api/generate.js` |

Configuradas en Vercel dashboard del proyecto. Para local: `.env.local` (gitignored).

---

## Deploy

Cada push a `main` deploya automáticamente. Para forzar manual:

```bash
vercel --prod
```

### Configuración Vercel (`vercel.json`)

- `framework: null`, `buildCommand: null`, `outputDirectory: "."` (static)
- `cleanUrls: true`
- **Cache**: `no-store` para HTML, `/js/`, `/styles/`, `/tokens/` (para iterar sin cache hell)
- **Assets**: `max-age=86400, must-revalidate` (1 día)
- Headers de seguridad: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`

---

## Flujo del usuario

1. Sidebar `+ Nueva propuesta` (shortcut `N`) → modal Staff Aug | Sprint
2. Builder se abre con chat a la izquierda + preview iframe a la derecha
3. **Turbo mode**: pega transcripción Granola/Gong → `POST /api/full-generate` → propuesta completa
4. **Iterative mode**: chat paso a paso (cliente, role, pricing, etc.) → `POST /api/generate` por turno
5. Preview se renderea via `renderDocumentStandalone()` en iframe srcdoc
6. Click `Descargar PDF` → abre pop-up con HTML standalone + `fitScript` → `window.print()` → user elige "Guardar como PDF"

---

## El loop del PDF (importante)

Tras 8+ iteraciones, la arquitectura final del PDF es:

- **CSS print** (`js/proposal-css.js`): tamaños generosos (section-title 15px, card padding 14x16, p 10px). Sin `height` fija, sin `overflow:hidden`. `break-after: page` por `.page`.
- **Distribución 5 páginas** (`js/templates.js → renderStaffAug`):
  1. Hero + blue-box
  2. Sección 1 Objetivo (4 cards) + Sección 2 Alcance (6 cards)
  3. Sección 3 Forma de trabajo (4 cards) + Roadmap (4 filas)
  4. Equipo (1 fila densa) + Riesgos (4 cards)
  5. Condiciones + Absorción + Disclaimer
- **fitScript en `js/builder.jsx → handleDownloadPDF`**: mide `scrollHeight` de cada `.page`; si excede 1010px aplica `page.style.zoom = scale`. Force `breakAfter='avoid'` en última page para evitar hoja vacía.
- **Server-side caps** (`api/full-generate.js`): `slice(0,2)` activities, `slice(0,4)` responsibilities, `trimWords` en summary/cards. Cinturón + tirantes.

⚠️ **Bugs conocidos pendientes** (ver `docs/HANDOFF.md` sección Roadmap):
- `zoom` no funciona en Firefox (necesita `transform: scale` fallback)
- Doble `setTimeout` antes de `window.print()` es race condition
- `window.open` retorna `null` si pop-up bloqueado y no se maneja

---

## Sistema de diseño

### Paleta Niuro

| Token | Hex | Uso |
|---|---|---|
| `--niuro-navy` | `#050F41` | Texto principal, sidebar, secciones oscuras |
| `--niuro-gold` | `#FFD166` | CTAs, accents, highlights |
| `--niuro-blue` | `#6694FF` | Secondary accent, links |
| `--niuro-cobalt` | `#3B5FE5` | Accent editorial, italic en títulos |
| `--niuro-warm-white` | `#FAF9F5` | Background default (nunca `#FFFFFF` puro) |
| `--niuro-parchment` | `#F5F0E8` | Card bg, surfaces alternas |

### Tipografía

- **Fraunces** (display serif) — títulos editoriales, summary del blue-box, cifras del pricing
- **Host Grotesk** (heading sans) — h1-h6, subtítulos, etiquetas
- **Inter** (body sans) — texto largo, cards, tablas
- **JetBrains Mono** (mono) — eyebrows, fechas, tags, código

### Voz de Niuro

Reglas no negociables (enforced en prompt + `cleanVoice()` server-side en `api/full-generate.js`):

- Primera persona plural (`nosotros`, `proponemos`).
- Tono founder a founder, cercano, directo. Vulnerable cuando cabe.
- **Palabras prohibidas** (reemplazo automático):
  - `potenciar` → `mejorar`
  - `robusto` → `sólido`
  - `transformador` → `profundo`
  - `sinergias` → `alineación`
  - `leverage` → `aprovechar`
  - `empower` → `habilitar`
  - `crucial` → `clave`
  - `holístico` → `integral`
  - `soluciones innovadoras` → `soluciones concretas`
  - `sin lugar a dudas` → `claramente`
  - `en resumen` → `en síntesis`
  - `profundamente` → `mucho`
  - `seamless` → `fluido`
  - `adicionalmente` → `además`
  - `—` (em-dash) → `:` o `,`
- Cards: máximo 32 palabras y 2 frases por descripción (trim server-side).
- Si falta un dato, escribe `Pendiente por confirmar`. **Nunca inventes** datos del cliente.

---

## Decisiones de arquitectura

- **Sin backend persistente**: herramienta interna del equipo comercial. Propuestas seed en `js/data.js`. Persistencia real está en el Roadmap.
- **React via CDN + Babel in-browser**: trade-off explícito. Cero-build > performance hasta migración formal.
- **Solo Groq, sin APIs pagas**: free tier 12k TPM Llama 70B, 30k TPM Llama 8B. Transcripciones largas se comprimen con Llama 8B antes de pasar a 70B (`compressIfNeeded` en `api/full-generate.js`).
- **Templates en JS string vs `<template>`**: usamos JS strings porque el preview vive en `<iframe srcDoc>` con origen opaco.
- **Cache no-store en /js/ /styles/**: decisión post-incidente de cache hell. Permite iterar sin pedirle al user `Cmd+Shift+R`.
- **Datos sensibles fuera del repo**: `uploads/` (propuestas reales) en `.gitignore`.

---

## Roadmap

### Bloqueador actual

- [ ] **Producción carga página en blanco**: Vercel SSO Protection sirve HTML "Authentication Required" en lugar de los `.js`. Babel intenta parsear → falla silenciosa. **Fix**: desactivar protección en https://vercel.com/niuro-mexicos-projects/cotizador-niuro/settings/deployment-protection

### Mejoras priorizadas

- [ ] Reemplazar `zoom` por `transform: scale` para soportar Firefox
- [ ] Logging server-side de trims (saber cuándo el LLM no respeta el prompt)
- [ ] Rate limiting en `/api/full-generate` (cualquier visitor quema TPM)
- [ ] Migrar a esbuild build step (latency real en preview por Babel runtime)
- [ ] Tests para `cleanVoice`, `trimWords`, `fitPages`

### A largo plazo

- [ ] Migrar a Vite + TS
- [ ] Persistencia real (Supabase / D1)
- [ ] Auth (Google SSO con Workspace de Niuro)
- [ ] Export directo a PDF server-side (sin depender de Cmd+P)
- [ ] Webhook a HubSpot al firmar
- [ ] Versionar plantillas (ver propuestas viejas con su CSS original)
- [ ] Razones sociales dinámicas por país

---

## Contribuir

Repo privado interno de Niuro. Para cambios:

1. Branch desde `main`: `git checkout -b mejora/nombre-corto`
2. Cambios. Si tocas la plantilla, edita `proposal-css.js` (la fuente real)
3. Verifica visualmente en `http://localhost:5173` con cualquier propuesta seed
4. PR a `main`. Vercel genera preview automático
5. Merge tras review

### Reglas no negociables al editar

- **Voz Niuro**: cualquier texto editorial nuevo respeta las palabras prohibidas
- **Sin guion largo**: usa puntos, comas, dos puntos, paréntesis
- **Print-ready**: cualquier bloque visual lleva `break-inside: avoid; page-break-inside: avoid`
- **`Pendiente por confirmar`** como placeholder, nunca datos inventados
- **No introducir build step** sin discutir (la decisión cero-build es consciente)
- **No tocar el prompt** de `api/full-generate.js` sin discutir (está afinado con few-shot LocalShop)

---

## Créditos

- Diseño y voz: **Tomás Ffrench-Davis** (MD Niuro México)
- Implementación: bundle exportado de Claude Design + iteración asistida con Claude Code
- Tipografías: Fraunces (Stephen Nixon), Host Grotesk (Source Foundry), Inter (Rasmus Andersson), JetBrains Mono

---

## Licencia

Privado · © Niuro · todos los derechos reservados.
