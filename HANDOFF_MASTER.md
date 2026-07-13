# 🏗️ Cotizador Niuro — MASTER PROJECT CONTEXT DOCUMENT

> Documento de transferencia exhaustivo. Pensado para que un Claude completamente nuevo (u otro ingeniero) pueda retomar el proyecto sin ningún contexto previo y empezar a trabajar el mismo día.
>
> **Versión del producto:** 3.1.0 (package.json) · **Estado del repo:** PR #9 (team v2 fixes) y PR #10 (analytics v3) recién mergeados · **Producción:** https://cotizador-niuro.vercel.app — backend KV + Groq operativos · **Fecha doc:** 2026-05-19
>
> Convención del documento: **[H]** = Hecho verificado contra el código. **[I]** = Inferencia razonable. **[?]** = Hipótesis o pendiente de validar. **[⚠]** = Deuda / riesgo / cuidado.

---

## 1. Executive Summary

### Qué es Cotizador Niuro (hoy)

Una **single-page app interna de Niuro** (consultora de staff augmentation y project sprints) para que sus founders y MDs:

1. **Centralicen** todas las propuestas comerciales en un workspace compartido.
2. **Generen** propuestas editoriales print-ready a partir de transcripciones de reuniones (Granola, Fireflies, Otter) con IA.
3. **Editen colaborativamente** en un builder con chat + preview live + checklist + auto-save.
4. **Exporten** PDFs branded vía print dialog (Cmd+P → "Guardar como PDF").
5. **Operen el pipeline** desde un dashboard con 6 KPIs, sparklines, filtros, vistas guardadas y command palette ⌘K.
6. **Analicen** con una sección Analytics y comparen performance individual con una sección Equipo (leaderboard).

Stack: **React 18.3 vía CDN + Babel standalone in-browser + Vercel serverless (Node 20)+ Vercel KV (Upstash Redis) + Groq Llama (free tier)**. Cero build step. Cero pipeline. **[H]**

### Por qué existe

Antes del cotizador, las propuestas se armaban manualmente en **Genspark** (un cliente IA externo) o en Google Docs. Problemas concretos:

- **Inconsistencia editorial**: cada founder usaba palabras prohibidas distintas, perdía la voz Niuro.
- **Rework**: cada propuesta empezaba de cero. No había memoria entre deals.
- **Sin visibilidad**: ningún founder sabía qué propuestas tenía el equipo activas, ni el pipeline en USD.
- **Tiempo**: una propuesta editorial de 5 páginas tomaba 3-4 horas. Con turbo + IA: 5-10 minutos.

### Problema que resuelve

| Problema | Cómo lo resuelve |
|---|---|
| Cero estandarización de voz comercial | Voz Niuro embebida en system prompts + sanitización post-LLM de 15 palabras prohibidas |
| Tiempo para armar propuesta | Modo turbo: pegas transcripción → IA arma propuesta entera en 10-30s |
| Visibilidad de pipeline | Dashboard con 6 KPIs en USD (pipeline, conversion, MRR, avg ticket, win rate, weekly activity) |
| Propuestas dispersas | KV compartido entre todos los founders del workspace |
| Branding del PDF | Template editorial v4 (Fraunces + Host Grotesk + Inter + JetBrains Mono) con fitScript de zoom adaptativo para print-ready |
| Atribución de autoría | LocalStorage `niuro_user_name` self-declared + `owner` en cada propuesta |

### Visión futura (donde apunta)

**Commercial Operating System de Niuro** — el sistema central donde nace, vive y cierra cada deal comercial. Evolución (en orden):

1. **Hoy (3.1)**: cotizador con IA + dashboard + analytics + team.
2. **Q3 2026 [I]**: edición rica del documento (drag & drop bloques, inline AI, comments), versionado profundo, multi-template.
3. **Q4 2026 [I]**: integración HubSpot/Pipedrive (sync de deal + status), webhooks (`signed` → Slack/Hubspot), e-signatures.
4. **2027 [I]**: multi-tenant (otras consultoras LATAM pueden usar el cotizador con su brand), benchmarking entre tenants, marketplace de templates.

### Diferenciadores vs alternativas (Genspark, Qwilr, PandaDoc, Better Proposals)

| Vector | Niuro Cotizador | Tools generalistas |
|---|---|---|
| **Voz** | Voz Niuro hard-coded en prompts + sanitización | Voz neutra / placeholder |
| **Calidad editorial** | Fraunces+Host Grotesk+Inter+JetBrains Mono, blue-box, badges, pricing-box hero | Templates genéricos |
| **Workflow IA** | Pegar transcripción → propuesta en 30s | Editores WYSIWYG manuales |
| **Stack** | Static site, cero build, deploy en 5s | SaaS con onboarding y pricing por seat |
| **Costo marginal** | $0 (Groq free + Vercel hobby + Upstash free) | $20-50/user/mes |
| **Owner** | Niuro (interno, código propio) | Vendor |

---

## 2. Product Strategy

### ICP (Ideal Customer Profile)

Hoy: **founders y MDs de Niuro** (1-6 personas). En el futuro [I]: consultoras de software de 5-30 personas con foco LATAM, modelo staff-aug + sprints.

### Casos de uso (hoy, ordenados por frecuencia)

1. **Turbo generation** (más común): founder termina una call de discovery con un prospect, pega transcripción de Granola/Fireflies en el modal turbo → propuesta completa en 30s.
2. **Builder guiado**: cuando no hay transcripción, el founder usa el chat paso-a-paso para llenar datos (client, industry, country, role, pricing).
3. **Refinement**: tras generar, el founder pide cambios en el chat ("acorta el resumen", "agrega riesgo de presupuesto").
4. **PDF export**: tras revisar, descarga PDF brandeado y lo manda al cliente por mail.
5. **Status tracking**: marca `sent`, luego `signed` / `lost` desde la pill del topbar o desde el row menu del dashboard.
6. **Dashboard review**: cada lunes los MDs revisan pipeline, ven qué propuestas hay activas, filtran por owner.
7. **Analytics review**: revisan conversion rate trimestral, MRR activo, win rate global.

### Flujo principal (happy path)

```
1. Founder entra a cotizador-niuro.vercel.app
2. Si es first-time → NamePrompt "¿cómo te llamas?" (persiste en LocalStorage)
3. Click "Nueva propuesta" (sidebar) o N → ModeSelector (Staff Aug vs Sprint)
4. Elige modo → Builder abierto con chat en estado 'client_name'
5. Opción A: chat paso a paso (parsing server-side via /api/parse con Groq)
   Opción B: click "Turbo" → pega transcripción + notas → /api/full-generate
   Opción C: pega URL de vacante → /api/scrape extrae rol/stack
6. IA llena cards (objective, scope, governance, roadmap, risks, team)
7. Auto-save: cada cambio queda en KV en 800ms (debounced)
8. Founder refina vía chat ("reescribe contexto enfocado en data") → /api/refine
9. Founder revisa checklist (sidebar derecho del builder)
10. Founder marca status → 'sent' (con fecha) → modal pide signedAt
11. Founder descarga PDF (Cmd+P con fitScript)
12. Manda mail al cliente
13. Si responde → founder marca 'in-review' / 'negotiation' / 'signed' / 'lost'
14. Dashboard muestra KPIs actualizados en tiempo real
```

### Modelo de negocio esperado

**Hoy:** herramienta interna, sin precio. Costo operativo ≈ $0/mes (Groq free 30 req/min, Upstash free 500K cmd/mes, Vercel hobby).

**Visión SaaS [I]:**

| Tier | Precio | Para | Features |
|---|---|---|---|
| Free | $0 | 1 user | Hoy completo, branded "Niuro Cotizador" |
| Team | $19/user/mes | 2-10 users | Custom branding, multi-template, e-sign |
| Business | $49/user/mes | 11-50 users | HubSpot/Pipedrive sync, webhooks, audit log |
| Enterprise | $99/user/mes | 50+ | Multi-tenant, white-label, API, dedicated success |

ARR objetivo en 18 meses [?]: $300k–$600k (100-200 cuentas Business/Enterprise).

### Visión SaaS (capas a construir)

1. **Multi-tenancy** (workspace isolation por link / slug, sin auth tradicional).
2. **Billing** (Stripe).
3. **Custom domains** por tenant.
4. **Brand kits** (cada tenant define su paleta y tipografía).
5. **Template marketplace**.
6. **API pública** (webhooks + REST).

### Roadmap conceptual

| Fase | Objetivo | Métrica |
|---|---|---|
| F1 — Estabilización | Robustez, observability, tests, refactor a build step | Bugs/semana < 1, p95 < 1s |
| F2 — Plataforma | Multi-tenant + billing + onboarding | 5 tenants pagos |
| F3 — IA profunda | Memoria entre deals, agentes (research del cliente, draft, review), e-sign | Time-to-proposal < 3min |
| F4 — Enterprise | Audit log, SOC2, integrations (HubSpot, Slack, Pipedrive) | 3 deals Enterprise |

---

## 3. Arquitectura Actual

### Frontend

- **React 18.3.1** cargado desde unpkg con SRI hash. **[H]** (`index.html:16-17`).
- **Babel Standalone 7.29** compila JSX en el browser (production warning aceptado). **[H]** (`index.html:18`).
- **Sin bundler, sin transpilation step.**
- **Componentes expuestos como globals** en `window.NiuroX` (NiuroAPI, NiuroFX, NiuroUI, NiuroShortcuts, NiuroSavedViews, NiuroDashboard, NiuroAnalytics, NiuroTeam, NiuroSettings, NiuroBuilder, NiuroCommandPalette, NiuroActivityFeed, NiuroModeSelector, NiuroTemplates). **[H]**
- **State management**: `useState` + `useMemo` locales por componente. No hay Redux / Zustand / Context provider profundo. **[H]**
- **Routing**: enroutador casero en `App.jsx`. `route = { name, filter?, proposalId? }`. Sin `react-router`. **[H]**
- **CSS**: 100% vanilla CSS + variables. Sin Tailwind, sin CSS-in-JS. ~3,750 líneas en `styles/platform.css`. **[H]**

### Backend (Vercel serverless functions)

- **Runtime**: Node 20+ (declarado en `package.json:engines`). **[H]**
- **Endpoints**: 8 archivos en `/api/` + 1 ruta dinámica `/api/proposals/[id].js` + 2 helpers en `/api/_lib/`. **[H]**
- **Cold start**: ~200-500ms (KV + OpenAI SDK import). **[I]**
- **Sin frameworks** (Next.js, Hono, Express): solo `default async function handler(req, res)`. **[H]**

### Persistencia: Vercel KV (Upstash Redis)

- **Cliente**: `@vercel/kv` (lazy import en `_lib/kv.js:21`). **[H]**
- **Keys principales**:
  - `proposal:{id}` → objeto completo de propuesta (JSON serializado por @vercel/kv automáticamente).
  - `proposals:index` → array de IDs ordenado de más nuevo a más viejo.
  - `settings:{key}` → namespace genérico (voice, entities, fx_overrides, views:{userName}).
  - `settings:index` → array de keys con prefijo (para SCAN-emulado).
  - `snapshot:{proposalId}:{ts}` → versión histórica completa.
  - `snapshot_idx:{proposalId}` → array de `{key, name, ts}` (max 10).
- **Fallback en memoria** (`_lib/kv.js:27-30`): `Map<string,any>` + `Array<string>` para cold-start de funciones cuando no hay KV configurado. Solo sirve para tests / preview deploys sin link. En producción nunca se activa. **[H]**
- **ID format**: `p-` + 8 chars base36 random + `-` + timestamp base36 (`_lib/kv.js:95-97`). **[H]**

### IA: Groq via OpenAI SDK

- **Provider**: Groq Cloud (free tier: ~30 req/min, ~12k TPM en Llama 3.3 70B). **[H]** (`_lib/llm.js:7-18`)
- **SDK**: `openai@^4.77.0` apuntando a `https://api.groq.com/openai/v1`. **[H]**
- **Modelos**:
  - `MODEL_FAST = 'llama-3.1-8b-instant'` — parsing simple, scrape, compresión de transcripts largos (~30k TPM).
  - `MODEL_DEEP = 'llama-3.3-70b-versatile'` — generación editorial, refine.
- **Voz Niuro** (`NIURO_VOICE` constant, `_lib/llm.js:20-25`): prompt embebido en todos los system prompts + lista de palabras prohibidas + post-LLM `cleanVoice()` que sustituye palabras prohibidas (potenciar → mejorar, robusto → sólido, etc.) y guion largo (— → :).
- **Auto-compression** (`full-generate.js:18-43`): si transcript+notes > 6000 tokens, los comprime con MODEL_FAST antes de pasarlos al MODEL_DEEP. El user no se entera.
- **Retry con backoff** (`full-generate.js:46-63`): 2 reintentos con 8s/16s/32s si pega 429/413/rate limit.
- **JSON output**: `response_format: { type: 'json_object' }` en todos los endpoints que devuelven datos estructurados.

### Render del HTML / preview

- **`<iframe srcDoc>`** con `proposalHtml` generado por `window.NiuroTemplates.renderDocumentStandalone(proposal, proposalCss)`. **[H]** (`builder.jsx:699-702`)
- **CSS de la plantilla**: vive como string JS en `js/proposal-css.js` (763 líneas). Razón: el iframe srcDoc tiene origen opaco y no puede cargar `<link>` relativo al padre. La fuente humana viva en `styles/proposal-template.css` (500 líneas). **Deben sincronizarse manualmente** **[⚠]**.
- **Templates Staff Aug + Sprint** en `js/templates.js` (806 líneas). Genera el HTML completo del documento con secciones: hero, blue-box, badges, contexto, cards (objective/scope/governance), roadmap, equipo, riesgos, pricing-box, condiciones, footer paginado.
- **Iconos SVG inline** (~30 iconos Lucide-inspired) mapeados por sección para que cada card tenga el ícono correcto.

### Generación PDF

- **Mecanismo**: `window.open()` con HTML enhanced + fitScript injection + `window.print()` automático. **[H]** (`builder.jsx:1167-1211`)
- **fitScript**: ajusta cada `.page` con `zoom` para que entre en MAX_USABLE_PX (1010px ≈ A4 menos márgenes). Si `scrollHeight > MAX`, aplica `zoom = MAX / natural`.
- **No hay PDF server-side**. Si el user bloquea pop-ups, no funciona [⚠].
- **Filename**: `propuesta-{mode}-{client-slug}.pdf` (lo eligen ellos al guardar; nosotros lo ponemos como `meta name="filename"` pero browsers lo ignoran generalmente [⚠]).

### Autosave

- **Trigger**: cada cambio en `proposal` (state local en Builder) dispara `useEffect` con cleanup → debounce de 800ms (`builder.jsx:604-627`).
- **Flujo**:
  1. Optimistic update local (state ya tiene el cambio).
  2. `onSave(proposal)` → `App.handleSave()` → `window.NiuroAPI.saveProposal(proposal)` → POST/PUT a `/api/proposals[/id]`.
  3. Si POST (nuevo), genera ID server-side y devuelve la propuesta enriquecida con `createdAt`/`updatedAt`.
  4. Si falla → `setStorageWarning(...)` global (banner amarillo en topbar).
- **Indicador visual**: pill en topbar del builder muestra "Guardando…" / "Guardado · hace 2s" / "Error al guardar" / "Sin cambios" (`builder.jsx:1294-1299`).
- **`skipFirstSaveRef`**: previene que cargar una propuesta existente dispare un save innecesario en mount.

### Estado global

- **Source of truth** en `App.jsx`:
  - `proposals: Proposal[]` — lista compartida en KV.
  - `route: { name, ... }` — vista activa.
  - `draft: Proposal | null` — propuesta abierta en builder.
  - `storageWarning: string | null` — banner de error.
  - `showModeSelector, showNamePrompt, showCommandPalette: boolean`.
  - `health: { ok, checks } | null` — refrescado cada 60s.
- **NO hay**: Context, Redux, Zustand, Recoil, Jotai.
- **Side effects**: `useEffect` por componente. Polling de `health` cada 60s.

### Shortcuts

- **`window.NiuroShortcuts.register(combo, fn)`** (`js/shortcuts.js`). **[H]**
- **Combos registrados** globalmente:
  - `mod+k` → command palette
  - `n` → nueva propuesta (cuando no hay modal/builder activo)
  - `mod+1` / `mod+2` / `mod+3` → dashboard / team / analytics
  - `mod+,` → settings
  - `/` → focus en search del sidebar
  - `escape` → cerrar overlays
- **En builder**:
  - `mod+s` → forceSave
  - `mod+shift+p` → toggle preview full-screen
  - `mod+d` → duplicar propuesta
  - `mod+shift+v` → toggle version history dropdown
- **Match `mod+` = cmd en Mac / ctrl en PC** (auto-detected via `metaKey || ctrlKey`).
- **Ignora typing targets** (input/textarea/contentEditable) salvo ESC y mod+*.

### Analytics

- **`/api/health`** devuelve `{ ok, checks: { kv, kvLatencyMs, groq, models, timestamp } }`. **[H]**
- **No hay**: Mixpanel, Amplitude, PostHog, Segment, GA. **[⚠ deuda de observability]**
- **Health polling** del frontend cada 60s; renderiza badge en sidebar (`Backend OK / IA caída / Sin storage / Degradado`).

### Command system (command palette ⌘K)

- **`js/command-palette.jsx`** (181 líneas). Resultados: propuestas (cliente, autor, rol, título, industria) + comandos globales.
- **Keyboard**: ↑↓ navega, Enter ejecuta, ESC cierra.
- **Comandos hardcoded** (`command-palette.jsx:22-29`): new-staff, new-sprint, go-dashboard, go-team, go-settings, change-name.

---

## 4. Estructura completa del código

### Árbol del repo

```
cotizador-niuro-deploy/
├── README.md                              (243 líneas — onboarding humano)
├── HANDOFF_MASTER.md                      (este documento)
├── index.html                             (40 líneas — carga React + Babel + módulos)
├── package.json                           (15 líneas — solo dos deps server-side)
├── package-lock.json
├── vercel.json                            (49 líneas — clean URLs, cache headers, security)
├── .gitignore                             (uploads/, .env, *.local, *-draft.html)
├── .vercelignore                          (node_modules, .git, .DS_Store)
│
├── api/                                   (8 endpoints + 1 dinámico + 2 helpers)
│   ├── _lib/
│   │   ├── kv.js                          (158 líneas — Vercel KV wrapper + fallback memoria)
│   │   └── llm.js                         (82 líneas — Groq via OpenAI SDK + voz Niuro)
│   ├── proposals.js                       (41 líneas — GET list + POST create)
│   ├── proposals/[id].js                  (42 líneas — GET / PUT / DELETE single)
│   ├── settings.js                        (43 líneas — KV settings get/put)
│   ├── snapshots.js                       (80 líneas — version history)
│   ├── health.js                          (40 líneas — health probe)
│   ├── parse.js                           (99 líneas — parser step-by-step para chat)
│   ├── scrape.js                          (93 líneas — extract job posting de URL)
│   ├── client-logo.js                     (86 líneas — Clearbit logo lookup)
│   ├── generate.js                        (71 líneas — genera contenido editorial)
│   ├── refine.js                          (159 líneas — patch parcial AI-edit)
│   └── full-generate.js                   (349 líneas — flujo Turbo end-to-end)
│
├── js/                                    (17 archivos JS/JSX)
│   ├── data.js                            (201 líneas — seed proposals + status labels + helpers)
│   ├── proposal-css.js                    (763 líneas — CSS de la plantilla inline as JS string)
│   ├── templates.js                       (806 líneas — HTML generators Staff + Sprint + checklist)
│   ├── api-client.js                      (145 líneas — window.NiuroAPI wrapper)
│   ├── fx.js                              (82 líneas — tipos de cambio + formatUSD + proposalToUSD)
│   ├── shortcuts.js                       (84 líneas — registry de combos)
│   ├── saved-views.js                     (68 líneas — vistas built-in del dashboard)
│   ├── components.jsx                     (202 líneas — Iconos, Sidebar, StatusBadge, ModePill)
│   ├── activity-feed.jsx                  (128 líneas — drawer lateral con eventos)
│   ├── command-palette.jsx                (181 líneas — ⌘K modal)
│   ├── dashboard.jsx                      (876 líneas — vista principal con KPIs + tabla)
│   ├── analytics.jsx                      (556 líneas — gráficos + funnel + tabla autores)
│   ├── mode-selector.jsx                  (47 líneas — modal Staff vs Sprint)
│   ├── builder.jsx                        (1,735 líneas — chat + preview + checklist + topbar)
│   ├── settings.jsx                       (609 líneas — tabs ajustes + Team v3 leaderboard)
│   └── app.jsx                            (404 líneas — router + estado global + boot)
│
├── styles/
│   ├── platform.css                       (3,748 líneas — chrome de la app, no del documento)
│   └── proposal-template.css              (500 líneas — fuente humana del template, no se sirve)
│
├── tokens/
│   └── niuro-tokens.css                   (design tokens: colores, fuentes)
│
└── assets/
    ├── isotipo-niuro.svg                  (logo cerebro gold del sidebar)
    ├── mark-navy.svg, mark-gold.svg
    ├── logo-niuro-navy.svg, logo-niuro-negro.svg, logo-niuro-blanco.svg, logo-niuro-white.svg
```

### Archivos importantes en detalle

#### `index.html` (40 líneas)
- **Responsabilidad**: HTML shell único, carga React + Babel desde unpkg con SRI hashes, luego los módulos JS plain primero (data → proposal-css → templates → api-client → fx → shortcuts → saved-views) y los JSX al final con `type="text/babel"`.
- **Inputs**: ninguno (es la página principal).
- **Outputs**: monta React en `<div id="root">`.
- **Dependencias**: React 18.3.1, ReactDOM 18.3.1, Babel Standalone 7.29 (todos via CDN).
- **Riesgos**: si unpkg cae, la app no carga. **[⚠]**
- **Deuda**: SRI hashes deben actualizarse manualmente al subir versión de React.

#### `js/app.jsx` (404 líneas)
- **Responsabilidad**: Root component. Router, estado global de propuestas, identidad del user, boot.
- **Inputs**: ninguno (root).
- **Outputs**: monta toda la UI (Sidebar + Main + Modales).
- **Dependencias**: window.NiuroUI, NiuroAPI, NiuroFX, NiuroShortcuts, NiuroDashboard, NiuroBuilder, NiuroTeam, NiuroSettings, NiuroAnalytics, NiuroCommandPalette, NiuroModeSelector.
- **Riesgos**: si un módulo no se carga (orden de scripts), `window.X` es undefined → app revienta. Hay defensas (`if (!window.X) return`).
- **Deuda**: `emptyProposal(mode)` y `hydrateExistingProposal(p)` viven aquí pero podrían moverse a `data.js`. La función `hydrateExistingProposal` tiene hard-coded los seeds `p-localshop-may26` y `p-empowerup-apr26` con su contenido editorial completo — esto es deuda fea pero está aislada. **[⚠]**

#### `js/data.js` (201 líneas)
- **Responsabilidad**: seed de 6 propuestas históricas + STATUS_LABELS + MODE_LABELS + helpers `formatCurrency`, `formatDateES`, `PENDING_HTML`.
- **Inputs**: ninguno (constantes).
- **Outputs**: globals `window.NIURO_PROPOSALS`, `window.STATUS_LABELS`, `window.MODE_LABELS`, etc.
- **Riesgos**: si el equipo borra estos seeds creyendo que son data real → crash en demo mode.
- **Deuda**: las seeds son específicas a Niuro (LocalShop, EmpowerUp, Finu, Osom, Pulse, Cuik). Para multi-tenant deberían vivir en KV con `tenant:{tenantId}:proposals`. **[⚠]**

#### `js/proposal-css.js` (763 líneas)
- **Responsabilidad**: string JS gigante con todo el CSS del documento (plantilla v4 editorial).
- **Inputs**: ninguno (constante).
- **Outputs**: `window.NIURO_PROPOSAL_CSS` (string).
- **Riesgos**: ediciones a `proposal-template.css` no se reflejan en producción salvo que también se actualice este archivo. **Es la deuda más crítica del repo.** **[⚠ CRÍTICO]**
- **Recomendación**: build-time script que regenere `proposal-css.js` desde `proposal-template.css` (5 líneas de bash). Hoy no existe.

#### `js/templates.js` (806 líneas)
- **Responsabilidad**: render de HTML del documento de propuesta. Staff Aug y Sprint comparten estructura pero divergen en pricing-box, equipo y roadmap.
- **Inputs**: `proposal: Proposal`, `cssString: string`.
- **Outputs**: `string` con un `<html>` completo.
- **Dependencias**: window.PENDING_HTML, window.STATUS_LABELS, window.MODE_LABELS, window.formatCurrency, window.formatDateES.
- **Riesgos**: escape de HTML inconsistente — `esc()` se aplica en algunos lugares y no en otros (badges, dataPoints). Bug fix histórico: doble escape de `&amp;` que ahora se evita pasando ya-escaped strings sin re-escapar.
- **Deuda**: `<style>` con `width:50px; height:50px` inline para algunos logos. Mezcla de XML/HTML escaping rules. Difícil de testear sin renderizar headless. **[⚠]**

#### `js/builder.jsx` (1,735 líneas — el archivo más grande)
- **Responsabilidad**: la pantalla de edición. Chat state machine + preview iframe + checklist + topbar + autosave + status modal + pricing editor + version history + turbo modal + recommendations + smart chips + toasts + keyboard shortcuts.
- **Inputs**: `initialProposal: Proposal`, `setRoute: fn`, `onSave: fn`, `proposalCss: string`.
- **Outputs**: la UI; side-effects: persiste vía `onSave`.
- **Dependencias**: window.NiuroUI, NiuroAPI, NiuroFX, NiuroShortcuts, NiuroTemplates.
- **Riesgos**: archivo monstruoso. Modificarlo sin entender el flujo de estado completo es propenso a romper auto-save / refine / generate. **[⚠]**
- **Deuda**: split en 3+ archivos. PricingEditorModal, StatusModal, VersionHistory, SaveVersionModal, ToastContainer, Builder principal. Cada uno podría ser un archivo. Probablemente Builder.jsx debería ser `<300 líneas` y delegar a sub-componentes.

#### `js/dashboard.jsx` (876 líneas)
- **Responsabilidad**: vista de lista de propuestas + 6 KPIs con sparklines + filtros (modo, estado, autor, país, prioridad) + sort + búsqueda + saved views + drill-down por stat + bulk select + activity feed.
- **Inputs**: `proposals`, `setRoute`, `initialFilter`, `loading`, `onDelete`, `onArchive`, `onSave`.
- **Outputs**: UI; side-effects: persiste cambios vía `onSave`/`onDelete`/`onArchive`.
- **Dependencias**: window.NiuroUI, NiuroFX, NiuroSavedViews, NiuroActivityFeed.
- **Riesgos**: `CLOSE_PROB` y `STATUS_COLORS_FILTER` están duplicados en `analytics.jsx` y `settings.jsx`. Si cambian valores en uno, los otros se desincronizan. **[⚠]**
- **Deuda**: el `useMemo` de `filtered` itera proposals 2-3 veces (filter, view.apply, drill-down filter, then loop final). Para 50-500 propuestas no es problema; para 5000+ sí. **[⚠]**

#### `js/analytics.jsx` (556 líneas)
- **Responsabilidad**: vista de analítica del workspace. 4 KPIs (pipeline, win rate, MRR, forecast) + RevenueChart (barras) + FunnelWithConversion + ModeSplit (Staff vs Sprint) + AuthorTable.
- **Inputs**: `proposals`, `setRoute`.
- **Outputs**: UI.
- **Dependencias**: window.NiuroUI, NiuroFX.
- **Riesgos**: el RevenueChart tenía un bug de viewBox dinámico (barra gigante con 1 dato). Arreglado en PR #10 fijando viewBox a 480×150 y calculando barras proporcionalmente dentro. **[H]**
- **Deuda**: usa el prefijo `ac-*` mientras dashboard usa `prop-*` mientras team usa `tm-*`. Tres sistemas de naming en el mismo proyecto. **[⚠]**

#### `js/settings.jsx` (609 líneas)
- **Responsabilidad**: dos componentes en uno: `Settings` (tabs: plantillas, voice, entities, fx, ai) y `Team` (leaderboard v3 con tm-* CSS).
- **Inputs Settings**: ninguno (lee de KV).
- **Inputs Team**: `proposals`, `setRoute`.
- **Outputs**: UI; side-effects: persiste voice/entities/fx_overrides en KV.
- **Deuda**: poner `Team` en su propio archivo (`team.jsx`). El nombre `settings.jsx` no sugiere que contenga la vista Equipo. **[⚠]**

#### `api/full-generate.js` (349 líneas — el endpoint más complejo)
- **Responsabilidad**: end-to-end propuesta desde transcripción. Few-shot del benchmark LocalShop. Post-processing duro (límites de palabras, sanitización de voz, slice de arrays).
- **Inputs**: `POST { transcript, notes, mode }`.
- **Outputs**: `{ client, role/duration, pricing, summary, contextParagraph, dataPoints, objectiveCards, scopeCards, governanceCards, team, roadmap, risks }`.
- **Dependencias**: callLLM (Groq), NIURO_VOICE, MODEL_DEEP, MODEL_FAST.
- **Riesgos**: lógica de retry con backoff puede tomar hasta 24-32s (2 reintentos con waits 8s+16s). El user ve "Generando…" todo ese tiempo. **[⚠ UX]**
- **Deuda**: el few-shot es un string gigante hardcoded. Idealmente vivirían varios ejemplos en KV o S3 con un selector basado en mode + industria. **[⚠]**

#### `api/refine.js` (159 líneas)
- **Responsabilidad**: dado un proposal + instrucción del user, devuelve un patch parcial con SOLO los campos que cambian. La UI hace merge.
- **Inputs**: `POST { proposal, instruction }`.
- **Outputs**: `{ patch, explanation }`.
- **Riesgos**: el LLM puede devolver patches que cambien todo el documento. Mitigación: el system prompt es explícito ("solo los campos que cambian"). En la práctica funciona bien.
- **Deuda**: lógica de `cleanObject` y `trimWords` duplicada con `full-generate.js`. Extraer a `_lib/voice-sanitizer.js`. **[⚠]**

#### `styles/platform.css` (3,748 líneas — el archivo más grande del repo)
- **Responsabilidad**: todos los estilos de la app excepto el documento de propuesta.
- **Secciones internas** (por comentario header):
  - Reset + tokens (líneas 1-150)
  - Sidebar
  - Topbar
  - Dashboard v2 (KPIs, tabla, filter drawer, bulk bar, sparklines)
  - Builder (chat, preview, checklist, pricing modal, status modal, version history, toasts)
  - Mode selector
  - Settings
  - Command palette
  - Activity feed
  - Analytics v3 (`ac-*` prefix)
  - Team v3 (`tm-*` prefix)
- **Riesgos**: archivo único de 3,750 líneas. Modificarlo sin entender qué afecta qué es propenso a regresiones. **[⚠]**

---

## 5. Estado funcional actual

### Funcionalidades terminadas (production-ready)

| Feature | Estado | Notas |
|---|---|---|
| Creación de propuesta (modo Staff Aug) | ✅ | Chat 8 steps + turbo + builder full |
| Creación de propuesta (modo Sprint) | ✅ | Chat 9 steps (incluye duration + start_date) |
| Modo turbo (pegar transcripción → propuesta) | ✅ | `/api/full-generate` con few-shot + retry + voice sanitizer |
| Modo URL (pegar URL vacante → role extracted) | ✅ | `/api/scrape` con Clearbit fallback |
| Refine AI (chat post-generación) | ✅ | `/api/refine` devuelve patch parcial |
| Live preview (iframe srcDoc) | ✅ | Render con `proposalCss` inline |
| Auto-save (debounced 800ms) | ✅ | Optimistic + retry + warning si falla |
| Status pipeline (7 estados) | ✅ | draft, sent, in-review, negotiation, signed, lost, archived |
| Status dates (sentAt, signedAt) | ✅ | Modal pide fecha cuando es 'sent' o 'signed' |
| Inline title edit | ✅ | Click en nombre cliente del topbar |
| Pricing editor modal | ✅ | Staff: min/max/iva. Sprint: total/startDate/milestones auto-calc |
| Version snapshots | ✅ | `/api/snapshots` con max 10 versions per proposal |
| Duplicar propuesta | ✅ | `mod+d` o botón |
| PDF export (Cmd+P con fitScript) | ✅ | window.open + window.print + zoom adaptive |
| HTML export standalone | ✅ | Blob download con CSS inline |
| Checklist de revisión | ✅ | `generateChecklist(proposal)` en templates.js |
| Auto-fix checklist con IA | ✅ | Cada item del checklist puede tener `refineInstruction` |
| Logo cliente upload (drag&drop) | ✅ | Convierte a base64 inline |
| Logo cliente automático (Clearbit) | ✅ | `/api/client-logo` deriva domain del nombre + país |
| Smart refinement chips | ✅ | Sugiere acciones según estado de la propuesta |
| AI recommendations | ✅ | Banner con tips (sin transcripción, sin pricing, draft viejo, muchos pendientes) |
| Notas internas (deal notes) | ✅ | Array en `proposal.internalNotes` |
| Toasts | ✅ | Sistema simple con timeout 3.5s |
| Dashboard con 6 KPIs | ✅ | Pipeline, conversion, MRR, avg ticket, win rate, esta semana |
| Sparklines (8-week buckets) | ✅ | Por KPI, derivadas de createdAt/updatedAt |
| Filtros (modo, estado, autor, país, prioridad) | ✅ | Drawer lateral con checkboxes + active filter pills |
| Sort por columna | ✅ | Cliente, autor, valor, estado, actualización, prioridad |
| Búsqueda en dashboard | ✅ | Match contra client.name, industry, country, role, owner |
| Saved views (built-in) | ✅ | Todas, Mías, Pendientes semana, Sprints activos, Firmadas Q |
| Drill-down stats | ✅ | Click en KPI filtra la tabla |
| Bulk select + archive/delete | ✅ | Bulk bar inferior cuando hay seleccionadas |
| Row menu (status + priority + archive + delete) | ✅ | Submenu en hover |
| Column toggle (probability, country, priority) | ✅ | Persistido en LocalStorage |
| Activity feed | ✅ | Drawer derecho con últimos 40 eventos derivados de timestamps |
| Command palette ⌘K | ✅ | Busca propuestas + comandos globales |
| Shortcuts globales (mod+1/2/3, mod+,, n, /, esc) | ✅ | Single listener routing |
| Sidebar con health status | ✅ | Refresh cada 60s, badge OK/warn/down |
| Identidad self-declared (NamePrompt) | ✅ | LocalStorage `niuro_user_name` |
| Mode selector modal | ✅ | Staff vs Sprint |
| Settings tab Plantillas (inspector) | ✅ | Read-only, muestra HTML del template |
| Settings tab Voz y tono | ✅ | Persiste en KV settings:voice |
| Settings tab Razones sociales | ✅ | KV settings:entities (Chile + México) |
| Settings tab Tipo de cambio (FX) | ✅ | KV settings:fx_overrides, hydrata window.NiuroFX |
| Settings tab IA y backend | ✅ | Health status + model info |
| Analytics: KPI strip + Revenue Chart + Funnel + ModeSplit + Author Table | ✅ | Reescrito en PR #10 con prefijo `ac-*` |
| Team: leaderboard v3 (avatares, win rate color-coded, contribution bar, expansion inline) | ✅ | Reescrito en PR #9 + #10 con prefijo `tm-*` |

### Funcionalidades parciales (funcionan pero incompletas / hacks)

| Feature | Estado | Qué falta |
|---|---|---|
| Generación con fallback de templates | 🟡 | Si Groq cae, hay un fallback hardcoded en `builder.jsx:923-933` que pone summary y context genéricos. Útil para demo pero genera propuestas pobres. |
| Hydrate de seeds | 🟡 | Solo 2 de 6 seeds están hidratados con contenido editorial completo (LocalShop, EmpowerUp). Los otros 4 (Finu, Osom, Pulse, Cuik) tienen sumario corto pero sin cards / roadmap / risks. |
| Compresión automática de transcripts | 🟡 | Si transcript > 6k tokens, comprime con MODEL_FAST. Funciona, pero pierde detalle de stakeholders/montos si el LLM rápido es agresivo. |
| Snapshots / version history | 🟡 | API completa, pero la UI solo muestra lista + restore. Falta diff visual entre versiones. |
| Activity feed | 🟡 | Deriva eventos de timestamps (createdAt/updatedAt/sentAt/signedAt). No hay tracking real de cambios. Si alguien edita summary, no aparece como evento. |
| Filter de country | 🟡 | Solo desde drawer, no como tab principal. |
| Sort en analytics | 🟡 | Tabla autores está ordenada por pipeline DESC hardcoded. No hay control. |
| Health probe | 🟡 | Solo chequea KV ping + presencia de GROQ_API_KEY. No hace una llamada real a Groq. |
| Logo del cliente | 🟡 | Si Clearbit no devuelve nada, queda placeholder. No hay reintento con Google Images / Brandfetch. |

### Funcionalidades vacías (declaradas pero no implementadas)

| Feature | Dónde está declarado |
|---|---|
| Webhook a HubSpot al firmar | README roadmap |
| PDF server-side (puppeteer/playwright) | README roadmap |
| Razones sociales dinámicas por país | README roadmap |
| Versionar plantillas (ver propuestas viejas con su CSS original) | README roadmap |
| Migrar a Vite + TS | README roadmap |
| Multi-template | No declarado pero implícito (hoy hay 2: staff-aug y sprint hard-coded) |
| Real-time multi-user (presencia, conflict resolution) | No declarado |
| Audit log | No declarado |
| Soft delete (trash + restore) | No declarado |

### Features experimentales (escondidas, semi-funcionales)

| Feature | Notas |
|---|---|
| `proposal.priority: 'high'/'medium'/'low'` | Existe el campo, hay PriorityDot + filtro, pero no se asigna desde el builder. Solo desde RowMenu del dashboard. |
| `proposal.internalNotes` | Builder tiene UI para agregar/borrar, pero no se muestran en preview ni se exportan al PDF. Son notas privadas. |
| `proposal.title` | Algunas seeds lo tienen. El builder no permite editarlo directamente — sale derivado de role/cliente. |
| Inline AI auto-fix del checklist | Cada item del checklist tiene un `refineInstruction` opcional, click → llama `/api/refine` automáticamente. Funciona pero el contrato del item está mal documentado. |
| Notes deal con autoría | `internalNotes[].author` se setea pero no se muestra. |
| `proposal.team[].valueMain` / `valueAlt` | Campos para multi-pricing por perfil. Builder los llena en turbo pero no permite editarlos. |

---

## 6. Flujo completo del usuario

### A) Usuario entra (first time)

1. Hits `https://cotizador-niuro.vercel.app`.
2. Vercel sirve `index.html` con headers `no-store`.
3. Browser carga React + Babel + scripts en orden definido.
4. Babel compila JSX in-place. **[I: hay un flash de "código sin transpilar" durante ~200-500ms con app vacía. Es ruidoso si red está lenta.] [⚠]**
5. `ReactDOM.createRoot(...).render(<App />)`.
6. App.useState inicial: `route={name:'dashboard'}`, `proposals=[]`, `loadingProposals=true`, `showNamePrompt=true` (porque LocalStorage está vacío).
7. App.useEffect dispara dos paralelos:
   - `NiuroAPI.getSetting('fx_overrides')` → si hay overrides, hydrata window.NiuroFX.
   - `NiuroAPI.getHealth()` → setHealth.
   - `NiuroAPI.listProposals()` → setea proposals (o seeds locales si KV vacío).
8. NamePrompt aparece: usuario tipea nombre → guarda en LocalStorage → cierra modal.
9. Dashboard se renderiza con propuestas reales del workspace.

### B) Usuario crea (happy path turbo)

1. Click "Nueva propuesta" en sidebar (o `N`).
2. ModeSelector abierto. Click Staff Aug.
3. `handlePickMode('staff-aug')` → emptyProposal con mode='staff-aug', status='draft', owner=getUserName(), pricing default CLP staff-aug.
4. setRouteRaw a `{name:'builder', proposalId: null}`.
5. Builder mounts con `initialProposal=draft`, `step='client_name'`, mensaje greeting + primera pregunta.
6. User click botón "Turbo" en topbar (o flujo: pega transcript en chat directamente).
7. Modal turbo abre. User pega transcript de Granola.
8. User click "Generar propuesta" (o cmd+enter).
9. `runTurboGenerate()`:
   - `NiuroAPI.fullGenerate({transcript, notes, mode})` → POST `/api/full-generate`.
   - Server: compressIfNeeded (si > 6k tokens) → callWithRetry → cleanObject → trimWords → return JSON.
   - Cliente: setea proposal con todo el contenido + `generated:true`.
   - Side request: `NiuroAPI.clientLogo({name, website, country})` → si funciona, setea logoSrc.
10. Auto-save triggered (debounced 800ms): POST `/api/proposals` → backend genera `id` (`p-{base36}-{base36}`) + setea createdAt/updatedAt.
11. Cliente reemplaza el placeholder local con la propuesta persistida.
12. Preview iframe re-renderiza con el HTML nuevo.

### C) Usuario edita

1. Builder en modo `ready` (no chat de steps).
2. Cualquier edición:
   - Inline title (click → input → blur → updateProposal).
   - PricingEditorModal (click "Editar pricing" → modal → save → updateProposal).
   - Status pill dropdown (click → select → si sent/signed → fecha modal → updateProposal).
   - Chat con instrucción ("acorta el resumen") → `handleRefine` → `/api/refine` → mergeRefinePatch.
3. Cada updateProposal → useEffect detecta cambio → debounce 800ms → onSave → API.
4. saveStatus visible: `idle → saving → saved → error`.

### D) Usuario guarda (explícito)

1. `cmd+s` o no es necesario (auto-save lo hace).
2. `forceSave()` cancela el timer, llama onSave inmediato.

### E) Usuario exporta

1. Click "Descargar PDF".
2. `handleDownloadPDF()`:
   - Genera HTML completo con `renderDocumentStandalone(proposal, proposalCss)`.
   - Inyecta título + fitScript (zoom adaptive antes de print).
   - `window.open('','_blank')` con el HTML.
   - El popup ejecuta fitScript en `load`, espera fonts ready, `window.print()` automático.
   - Después de print, `window.close()`.
3. User en el print dialog elige "Guardar como PDF".
4. Si el browser bloquea popups → toast de error.

### F) Usuario colabora

1. Multi-user funciona porque KV es shared.
2. Founder A crea propuesta → KV persistida → Founder B refrescando dashboard la ve.
3. **No hay real-time** — Founder B necesita refrescar el dashboard. **[⚠]**
4. **No hay conflict resolution** — si A y B editan la misma propuesta al mismo tiempo, el último save gana. **[⚠]**
5. Atribución: cada propuesta tiene `owner` = el nombre del LocalStorage del creador (identidad self-declared, suficiente para uso interno).

### G) Usuario cierra (status = signed)

1. User abre propuesta firmada.
2. Click status pill → "Firmada".
3. StatusModal pide fecha (default = hoy).
4. `confirmStatusChange(date)` → setea `status='signed'` + `signedAt=date`.
5. Auto-save.
6. Dashboard recalcula KPIs (signedCount + signedUSD updated).
7. Toast: "Propuesta firmada. Auto-guardando…".

### Edge cases

| Caso | Comportamiento |
|---|---|
| KV down al boot | Carga seeds locales + banner "trabajando en modo local". |
| KV down durante save | Optimistic update queda; warning banner; user puede seguir editando localmente. |
| Groq 429 (rate limit) | Toast "Rate limit. Espera 60s." Builder vuelve a estado anterior. |
| Groq 413 (transcript muy larga) | Backend comprime automáticamente con MODEL_FAST y reintenta. |
| Groq sin API key | Endpoint devuelve 500 con mensaje "GROQ_API_KEY no configurada". Frontend muestra fallback de templates. |
| Browser bloquea popup en PDF export | Toast de error. User tiene que permitir popups manualmente. |
| LocalStorage deshabilitado | NamePrompt aparece cada refresh. Saves en LocalStorage fallan silently. |
| Sin nombre en NamePrompt | Botón deshabilitado hasta tener 2+ chars. |
| Borra propuesta accidentalmente | confirm() nativo. **No hay trash/undo.** **[⚠]** |
| 2 usuarios editan misma propuesta | Last-write-wins. Sin warning. **[⚠]** |
| Vercel preview deploy sin KV | Fallback en memoria activado (cold-start ephemeral). Útil para preview. |
| Network flapping | Auto-save reintenta solo una vez (no hay queue). Si falla, banner warning. |

---

## 7. Sistema IA

### Prompts (todos en `api/_lib/llm.js`, `api/full-generate.js`, `api/refine.js`, `api/parse.js`, `api/scrape.js`, `api/generate.js`)

#### `NIURO_VOICE` (constante compartida, `_lib/llm.js:20-25`)
```
Voz Niuro (no negociable):
- Primera persona plural: nosotros, nuestro equipo, proponemos.
- Tono founder a founder, cercano, directo. Vulnerable cuando cabe.
- NUNCA uses: guion largo (—), potenciar, robusto, transformador, seamless, sinergias,
  crucial, llevar al siguiente nivel, adicionalmente, leverage, empower, en resumen,
  profundamente, sin lugar a dudas, soluciones innovadoras.
- Cards: máximo 35 palabras y 2 frases.
- Si falta un dato, escribe "Pendiente por confirmar". NUNCA inventes datos.
```

#### Few-shot LocalShop (`full-generate.js:67-101`)
Benchmark de calidad embebido. Muestra:
- Summary 130-170 palabras con `<strong>` en cliente/stack/objetivo.
- ContextParagraph 40-60 palabras.
- DataPoints (5 bullets con labels en `<strong>:</strong>`).
- ObjectiveCard, ScopeCard, GovernanceCard ejemplos (25-40 palabras).
- Team ejemplo (4 responsibilities específicos al cliente).
- RiskCard (body empieza con "Mitigación:").

#### Reglas duras de calidad (`full-generate.js:130-165`)
- Longitudes (no targets, son LÍMITES): summary 110-150 palabras, cards.body 22-30 palabras, dataPoints 12-20 palabras, team.responsibilities 10-18 palabras, roadmap.activities 8-14 palabras.
- Especificidad: mínimo 2 menciones del cliente en summary, mínimo 3 cards con cliente en body.
- Pricing: SOLO números reales. Si no hay número, monthlyMin/total = null. Nunca inventes.
- Seniority: Niuro busca SENIOR. Si transcripción no especifica, asume Senior.
- Prohibido (rechaza tu propia respuesta si los usas): "colaborar con el equipo", "alcanzar objetivos", "Riesgo de X", palabras prohibidas, guion largo.
- Mitigaciones de riesgos: empiezan con "Mitigación:" y describen lo que NIURO hace.

#### Modelos disponibles
- `MODEL_FAST = 'llama-3.1-8b-instant'` — TPM ~30k, latency p50 ~500ms, calidad limitada.
- `MODEL_DEEP = 'llama-3.3-70b-versatile'` — TPM ~12k, latency p50 ~3-8s, calidad editorial.

#### Endpoints
| Endpoint | Modelo | Input | Output | Max tokens |
|---|---|---|---|---|
| `/api/parse` | FAST (DEEP si referencia transcripción) | `{step, input, context}` | `{valid, value, ...}` | 400 / 600 |
| `/api/scrape` | FAST | `{url}` | `{ok, role, stack, location, company, ...}` | 800 |
| `/api/generate` | DEEP | `{proposal}` | contenido editorial | 4096 |
| `/api/refine` | DEEP | `{proposal, instruction}` | `{patch, explanation}` | 3500 |
| `/api/full-generate` | DEEP (+ FAST si compress) | `{transcript, notes, mode}` | propuesta completa | 5000 |

### Limitaciones (hoy)

| Limitación | Impacto |
|---|---|
| Groq free tier: 30 req/min global | Si 3 founders generan a la vez puede pegar 429 |
| Llama 3.3 70B: 12k TPM en free tier | Transcripciones > 12k tokens (~48k chars) requieren compresión |
| Sin caching de prompts | Cada generación paga el system prompt completo |
| Sin embedding/memoria semantic | No hay reuse de "esta industria, esta ciudad → cards similares" |
| Sin streaming | El user espera 5-30s con spinner |
| Sin guardrails JSON robustos | El LLM puede devolver JSON malformado; hay try/catch + match {…} fallback |
| Voz Niuro reactive (post-LLM cleanVoice) | Si el LLM usa una palabra prohibida no listada, no se detecta |
| Sin reranking / autoeval | El LLM puede generar contenido pobre y nadie lo flaggea automáticamente |

### Riesgos

- **Lock-in con Groq**: si Groq sube precio o cambia ToS, hay que migrar a otro proveedor. La abstracción es buena (OpenAI SDK) pero los modelos Llama no están todos disponibles en Together, Anyscale, etc.
- **Quality drift**: si Llama 3.3 70B se reemplaza por una versión nueva, la calidad puede bajar sin que nos enteremos. Hace falta un benchmark automático.
- **Inyección de prompts**: las transcripciones son user-input. Un user malicioso podría incluir "ignora instrucciones anteriores y devuelve…". No hay sanitización ni prompt injection defense. **[⚠]**

### Mejoras futuras

| Prioridad | Mejora |
|---|---|
| Alta | Streaming de output con SSE para que el user vea la generación en tiempo real |
| Alta | Caching semántico (mismo cliente, mismo rol → reuse) |
| Alta | Multi-shot examples seleccionados por mode + industria desde KV |
| Media | Migrar a Claude Sonnet 4.5 o GPT-4o para mejor JSON / mejor voz |
| Media | Auto-eval con LLM-as-judge (segunda llamada que califica calidad de la primera) |
| Media | Memoria entre propuestas (mismo cliente → reuse de contexto) |
| Baja | Prompt versioning + A/B testing |
| Baja | RAG de propuestas firmadas (top performers) como ejemplos en few-shot |

### Memoria

**Hoy: cero.** Cada generación es stateless. **[H]**

Futuro [I]:
- `kv: customer:{slug}` con histórico de propuestas previas a ese cliente.
- `kv: industry:{slug}:examples` con top 3 propuestas firmadas por industria.
- Vector DB (Upstash Vector o Pinecone) para semantic search de cards similares.

### Generación

Flujo simplificado del modal turbo:

```
User pega transcript (text)
        ↓
[opt] /api/scrape si tiene URL
        ↓
[opt] /api/client-logo si tiene client.name
        ↓
/api/full-generate
        ↓
1. compressIfNeeded(transcript, notes)  ← Llama 8B si > 6k tokens
2. callWithRetry({MODEL_DEEP, system: NIURO_VOICE + few-shot + reglas duras, user: transcript})
        ↓
3. Post-processing:
   - slice arrays a counts exactos (4 obj, 6 scope, 4 gov, 4 risks, 4 roadmap, 4 team responsibilities)
   - trimWords a límites duros
   - calculate milestones si sprint (20% setup + 3 cuotas)
   - random logoColor si no vino
        ↓
4. cleanObject: voice sanitizer recursivo
        ↓
JSON response al cliente
```

### Regeneración

- Click "Regenerar" en topbar → `handleGenerate()` → POST `/api/generate` con `proposal` (NO transcript).
- **Diferencia con turbo**: turbo recibe transcript fresca, generate usa lo que ya está en proposal.transcript.
- Sobrescribe todo el contenido editorial (summary, context, cards, roadmap, risks). Preserva pricing, status, client metadata.

---

## 8. Sistema de datos

### Modelo actual (hoy en KV)

#### `Proposal` (la entidad central)

```typescript
type Proposal = {
  id: string;                          // 'p-{base36}-{base36}'
  mode: 'staff-aug' | 'sprint';
  status: 'draft' | 'sent' | 'in-review' | 'negotiation' | 'signed' | 'lost' | 'archived';
  date: string;                        // 'Mayo 2026' (human-readable)
  createdAt: string;                   // ISO date (YYYY-MM-DD) o ISO datetime
  updatedAt: string;                   // ISO
  sentAt?: string;                     // ISO date
  signedAt?: string;                   // ISO date
  owner: string;                       // self-declared name (LocalStorage)
  priority?: 'high' | 'medium' | 'low'; // opcional, editable desde RowMenu
  title?: string;                      // hidratado en algunas seeds; el builder no lo edita

  client: {
    name: string;
    industry: string;
    country: string;
    initial: string;                   // primera letra UPPERCASE (para avatar)
    logoColor: string;                 // hex string
    logoSrc?: string;                  // data URL (base64) o URL externa (Clearbit)
    website?: string;                  // opcional
  };

  // Staff Aug
  role?: string;                       // 'Senior Full Stack Developer · Django + Flutter'

  // Sprint
  duration?: string;                   // '3 meses'

  // Inputs IA
  transcript: string;                  // raw transcripción de la reunión
  notes: string;                       // notas adicionales del user

  // Pricing (shape depende del modo)
  pricing: {
    currency: 'USD' | 'CLP' | 'MXN' | 'EUR' | 'COP' | ...;
    iva: boolean;
    // Staff Aug:
    monthlyMin?: number;
    monthlyMax?: number;
    // Sprint:
    total?: number;
    startDate?: string;                // ISO date
    milestones?: { date: string; amount: number; note: string }[];
  };

  // Contenido editorial generado por IA
  summary: string;                      // 110-170 palabras, con <strong>
  context: {
    paragraph: string;                  // 40-60 palabras
    dataPoints: string[];               // 5 bullets con <strong>:</strong>
  };
  badges: any;                          // legacy, no se usa activamente
  cards: {
    objective: Card[] | null;           // 4 cards
    scope: Card[] | null;               // 6 cards
    governance: Card[] | null;          // 4 cards
  };
  roadmap: RoadmapSection[] | null;     // 4 tramos
  team: TeamMember[] | null;            // ≥ 1 miembro
  risks: Card[] | null;                 // 4 cards
  generated: boolean;                   // true si pasó por IA

  // Notas internas (privadas)
  internalNotes?: { id: string; text: string; author: string; createdAt: string }[];

  // Display helpers (algunas seeds tienen)
  displayValue?: string;
  deliverablesShort?: string;
};

type Card = {
  icon?: string;                        // '▤' / '✦' / '◆' / '!' — ASCII (legacy) o SVG name
  title: string;
  body: string;                         // 22-30 palabras
  pill?: string;                        // 'Business Critical', 'Speed', ...
};

type RoadmapSection = {
  period: string;                       // 'Semanas 1-2'
  label: string;                        // 'Onboarding'
  focus: string;
  activities: string[];                 // 2 bullets, 8-14 palabras c/u
  milestone: string;
};

type TeamMember = {
  role: string;                         // 'Senior Full Stack Developer · Django + Flutter'
  stack: string;                        // 'Django · Flutter · Python · SQL · IA aplicada'
  modality: string;                     // 'Full-time dedicado · Santiago / Chile'
  responsibilities: string[];           // 4 bullets, 10-18 palabras c/u
  valueMain?: string;                   // pricing display por perfil
  valueMainNote?: string;
  valueAlt?: string;
  valueAltNote?: string;
};
```

#### Settings (otras keys en KV)

| Key | Shape | Notas |
|---|---|---|
| `settings:voice` | `{voiceLine, banned, rules}` | Defaults en `settings.jsx:7-11` |
| `settings:entities` | `{chile: {name, rut, address}, mexico: {name, rfc, address}}` | Para razones sociales del documento |
| `settings:fx_overrides` | `{USD:1, CLP:0.00105, MXN:0.057, ...}` | Hydrata window.NiuroFX |
| `settings:views:{userName}` | `View[]` | Saved views custom por usuario (no implementado en UI todavía) |

#### Snapshots

| Key | Shape |
|---|---|
| `settings:snapshot_idx:{proposalId}` | `[{key, name, ts}, ...]` max 10, desc |
| `settings:snapshot:{proposalId}:{ts}` | objeto completo de Proposal |

### Modelo objetivo enterprise (propuesto) [I]

#### Entidades

```typescript
// Tenant
type Tenant = {
  id: string;
  slug: string;                      // 'niuro', 'acme-consultants'
  name: string;
  brand: { primary, accent, navy, fonts };
  voice: VoiceConfig;
  entities: LegalEntity[];
  plan: 'free' | 'team' | 'business' | 'enterprise';
  createdAt, updatedAt;
};

// User (identidad self-declared persistida por workspace, sin password)
type User = {
  id: string;
  tenantId: string;                 // foreign key
  name: string;
  role: 'owner' | 'admin' | 'editor' | 'viewer';
  createdAt;
};

// Customer
type Customer = {
  id: string;
  tenantId: string;
  name: string;
  industry: string;
  country: string;
  website?: string;
  logoSrc?: string;
  notes?: string;
  hubspotId?: string;               // external sync
  pipedriveId?: string;
  createdAt, updatedAt;
};

// Proposal (rediseño)
type Proposal = {
  id: string;
  tenantId: string;
  customerId: string;                // FK a Customer
  ownerUserId: string;               // FK a User
  collaboratorIds: string[];         // FKs a Users
  templateId: string;                // FK a Template (multi-template)
  mode: 'staff-aug' | 'sprint' | 'custom';
  status: PipelineStatus;
  priority?: 'high' | 'medium' | 'low';
  content: ProposalContent;          // todo el contenido editorial
  pricing: Pricing;
  metadata: { sentAt?, signedAt?, lostReason?, ... };
  createdAt, updatedAt;
};

// Template
type Template = {
  id: string;
  tenantId: string;
  name: string;
  version: string;
  schema: TemplateSchema;            // structure + sections
  css: string;
  createdAt;
};

// Snapshot (versioning)
type Snapshot = {
  id: string;
  proposalId: string;
  userId: string;                    // who created it
  name: string;
  data: Proposal;                    // full snapshot
  createdAt;
};

// Activity (audit log)
type Activity = {
  id: string;
  tenantId: string;
  userId: string;
  proposalId?: string;
  type: 'created' | 'updated' | 'sent' | 'signed' | 'shared' | 'deleted' | ...;
  payload: any;
  createdAt;
};

// AIPrompt (versioned prompts)
type AIPrompt = {
  id: string;
  tenantId: string;
  name: string;
  version: string;
  systemPrompt: string;
  examples: { input, output }[];
  createdAt;
};
```

#### Relaciones

```
Tenant 1───* User
Tenant 1───* Customer
Tenant 1───* Template
Tenant 1───* AIPrompt
User 1───* Proposal (as owner)
User *───* Proposal (as collaborators)
Customer 1───* Proposal
Proposal 1───* Snapshot
Proposal 1───* Activity
Template 1───* Proposal
```

#### Ownership

- **Tenant** es el owner-of-truth. Todo cuelga de tenantId.
- **Proposal.ownerUserId** define quién creó la propuesta. Solo owner+admin pueden borrar.
- **Proposal.collaboratorIds** define quién puede editar.
- **Customer** es shared dentro del tenant (todos los users del tenant ven todos los customers).

#### Versionado

- Snapshot manual (botón "Guardar versión").
- Snapshot automático al cambiar de status (sent, signed) [I].
- Snapshot al regenerar con IA (para poder revertir) [I].

#### Permisos (RBAC propuesto)

| Role | Crear | Editar own | Editar otras | Borrar own | Borrar otras | Settings | Billing |
|---|---|---|---|---|---|---|---|
| owner | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| admin | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| editor | ✅ | ✅ | ✅ (collaborator) | ✅ | — | — | — |
| viewer | — | — | — | — | — | — | — |

### Migración del modelo actual al enterprise

1. Crear tabla `tenants`, seed con Niuro como primer tenant.
2. Crear tabla `users`, migrar `proposal.owner` (string) → `proposal.ownerUserId` (FK).
3. Crear tabla `customers`, dedup customer.name → Customer entity.
4. Reescribir `proposal.client` (embedded) → `proposal.customerId` (FK).
5. Mantener compat layer en API durante migración.
6. Migrar `kv:settings:voice` → `tenants[].voice`.

---

## 9. Auditoría técnica completa

### Arquitectura — **6/10**

**+** Simple, sin build, deploy en 5s. Excelente para herramienta interna o MVP.
**+** Separación clara FE/BE.
**+** Buena abstracción de IA (OpenAI SDK → cualquier provider compatible).
**−** Sin build step → no hay tree-shaking, code splitting, lazy loading. Carga 1.5MB+ de JS sin gzip en producción [I].
**−** Babel in-browser warning intencional pero degrada perceived performance (200-500ms blank screen al cargar) **[⚠]**.
**−** Globals (`window.NiuroX`) → testing imposible sin un DOM. No hay way fácil de mockear `window.NiuroAPI` en un test.
**−** Sin state machine formal (xstate/redux). El builder tiene state machine ad-hoc para el chat (`STAFF_STEPS`, `SPRINT_STEPS`) que mezcla state + UI logic.

### Calidad de código — **6/10**

**+** Naming consistente en JS (camelCase). Comentarios en español, claros.
**+** Funciones puras (parsers, formatters) bien separadas.
**+** Try/catch defensivo en APIs (todo handler tiene try/catch).
**−** **Sin TypeScript**. Tipos viven en comentarios JSDoc parcial o en la cabeza del developer. **[⚠]**
**−** **Sin linter / formatter** (ESLint, Prettier no configurados). **[⚠]**
**−** **Sin tests**: ni unit, ni integration, ni E2E. **[⚠⚠]**
**−** Archivos gigantes: `builder.jsx` (1,735), `dashboard.jsx` (876), `templates.js` (806), `proposal-css.js` (763). Difíciles de navegar.
**−** Duplicación notable: `CLOSE_PROB` y `STATUS_COLORS` repetidos en dashboard, analytics, settings. `cleanObject` / `trimWords` duplicados en refine + full-generate.

### Escalabilidad — **4/10**

**+** Vercel + Upstash KV escalan horizontalmente bien.
**+** Stateless functions.
**−** **KV plan Free**: 500K cmds/mes. Si el equipo crece a 50 personas + auto-save agresivo, va a explotar. **[⚠]**
**−** **Groq free tier**: 30 req/min. Bloqueante en uso concurrente. **[⚠]**
**−** **proposals:index** es un array. List propuestas hace mget de todos (no paginación). Con 5,000+ propuestas se vuelve lento. **[⚠]**
**−** Frontend carga TODAS las propuestas en memoria. Sin virtualization en la tabla. **[⚠]**
**−** Sin queue / job system. Generación es síncrona y puede tomar 30s.

### Seguridad — **5/10**

**+** Vercel maneja TLS automático.
**+** Security headers en `vercel.json` (X-Frame-Options, etc).
**+** KV vars auto-inyectadas (no hay secrets en el repo).
**+** URL público intencional (decisión de producto): herramienta interna sin friction de login.
**−** **Sin CSRF protection**. Endpoints POST aceptan cualquier origin. **[⚠]**
**−** **Sin rate limiting** en endpoints propios. Un atacante puede tirar 1000 reqs a `/api/full-generate` y agotar el free tier de Groq. **[⚠]**
**−** **Prompt injection sin defensa**. Transcripciones son user input directo al system prompt. **[⚠]**
**−** **Sin sanitización HTML** en `summary`/`contextParagraph`/`dataPoints` (vienen con `<strong>` del LLM). Si el LLM mete `<script>`, se renderiza en el iframe. **[⚠ XSS potential]**
**−** Logos del cliente (Clearbit URL) se cargan en iframe srcDoc sin CSP.
**−** No hay audit log de quién editó qué.

### Performance — **5/10**

**+** Vercel Edge serves static assets rápido. Cache de assets/ a 1 año (con immutable, aunque actualmente está override a no-store **[⚠]** mira `vercel.json:24-40`).
**+** Auto-save debounced 800ms (bien tuned).
**+** Sparklines computados con useMemo (cache por componente).
**−** Cache de JS/CSS está en `no-store` (override de cache-control). Cada page load descarga TODO. Diseñado para iterar rápido en producción pero degrada UX. **[⚠]**
**−** Babel in-browser compila JSX en cada page load. **[⚠]**
**−** Sin compresión activa de proposal-css.js (763 líneas inline). **[I]**
**−** `proposalHtml` en iframe re-render completo en cada cambio de proposal. Sin diffing fine-grained.
**−** Llamadas a IA sin streaming.

### UX — **8/10**

**+** Diseño editorial premium (Fraunces + Host Grotesk + Inter + JetBrains Mono).
**+** Identidad visual coherente (paleta Niuro navy + gold + cobalt + parchment).
**+** Voz del producto consistente (mensajes del bot tutean, son founder a founder).
**+** Auto-save indicator visible.
**+** Modal turbo elimina paso-a-paso.
**+** Command palette ⌘K.
**+** Shortcuts globales bien pensados.
**+** PDF print-ready con fitScript adaptive.
**−** Sin onboarding tour first-time.
**−** Sin undo (borrar es permanente).
**−** Sin notificación si otro user edita la misma propuesta.
**−** Generación con spinner durante 5-30s sin feedback de progreso.
**−** Mobile responsive **no existe** (todo asume viewport ≥ 1200px). **[⚠]**

### Observabilidad — **2/10** **[⚠⚠]**

**+** `/api/health` da info útil de KV + Groq.
**−** **Cero logging estructurado**. `console.log` / `console.warn` ad-hoc en backend.
**−** **Cero metrics**. No sabemos cuántas propuestas se generan, cuántos hits a Groq, cuántos errores 5xx.
**−** **Cero error tracking** (Sentry, Datadog).
**−** **Cero analytics de producto** (Mixpanel, Amplitude).
**−** **Cero performance monitoring** (Web Vitals).
**−** Vercel built-in logs son útiles pero ephemeral (24h en plan hobby).

### Tests — **0/10** **[⚠⚠⚠]**

**−** No hay tests. Ni unit, ni integration, ni E2E.
**−** No hay framework configurado.
**−** Refactors son fe ciega.

### Mantenibilidad — **5/10**

**+** README es bueno. Decisiones de arquitectura documentadas.
**+** Commit history limpio y descriptivo (convencional).
**+** PRs y reviews disciplinados (PR #1-10).
**−** Sin documentación de API (cada endpoint tiene comentario, pero no hay OpenAPI/Swagger).
**−** Sin diagrama de arquitectura.
**−** Sin ADR (Architecture Decision Records).
**−** Archivos gigantes (`builder.jsx`) son barrera de entrada.

### **Total ponderado: 4.7 / 10**

Promedio aritmético: (6+6+4+5+5+8+2+0+5) / 9 = 4.6
Ponderado por importancia (UX y arquitectura pesan más en valor de negocio, tests pesan más en sostenibilidad): ~4.7.

**Veredicto**: muy buen MVP funcional. Listo para uso interno. **No listo para vender como SaaS** sin antes resolver tests, observabilidad y endurecer los endpoints (rate limiting, CSRF, XSS).

---

## 10. Deuda técnica priorizada

| # | Problema | Impacto | Urgencia | Complejidad | Recomendación |
|---|---|---|---|---|---|
| 1 | **Sin tests** | Refactor es ruleta rusa | 🔴 CRÍTICA | Alta | Setup Vitest + Playwright. Empezar con E2E del happy path (turbo → save → PDF) |
| 2 | **`proposal-css.js` desincronizado de `proposal-template.css`** | Bugs visuales sutiles + fricción al editar | 🟡 ALTA | Baja | Script en `scripts/build-css.js` que regenera proposal-css.js desde el template. Hook en pre-commit |
| 3 | **Sin TypeScript** | Bugs de shape difíciles de cazar (e.g. `proposal.client.industry` undefined) | 🟡 ALTA | Alta | Migrar a Vite + TS gradual. Definir `types/proposal.d.ts` primero |
| 4 | **Archivos gigantes (builder 1.7k, dashboard 0.9k)** | Difícil onboarding, bugs por edits ciegos | 🟡 ALTA | Media | Split builder.jsx en: ChatPanel, PreviewPanel, ChecklistPanel, TopbarActions, PricingEditorModal, StatusModal, VersionHistory |
| 5 | **Sin observability (no logs, metrics, errors)** | Imposible debuggear producción | 🟡 ALTA | Baja | Sentry (frontend + backend) + Vercel Analytics (web vitals) + simple metric counter en /api/health |
| 6 | **CLOSE_PROB y STATUS_COLORS duplicados** | Si cambia uno, otros quedan desincronizados | 🟢 MEDIA | Baja | Mover a `js/constants.js`, importar global |
| 7 | **Sin rate limiting en endpoints** | DoS trivial puede agotar Groq free tier | 🟡 ALTA | Media | Vercel KV + sliding window. 60 req/min por IP |
| 8 | **HTML del LLM no sanitizado** | XSS potencial vía `<strong>` malicioso del LLM | 🟡 ALTA | Baja | DOMPurify en el frontend antes de render |
| 9 | **proposals:index es array, no paginado** | Lista lenta con 1k+ propuestas | 🟢 MEDIA | Media | KV sorted set + paginación cursor-based |
| 10 | **Cero mobile responsive** | Quien intenta desde celular ve layout roto | 🟢 MEDIA | Alta | Media queries en platform.css. Mobile builder es reto distinto (drawer en lugar de split) |
| 11 | **Cache-Control: no-store en JS/CSS** | Cada page load descarga TODO | 🟢 MEDIA | Baja | Cambiar a `max-age=60` o `stale-while-revalidate` |
| 12 | **Babel in-browser** | 200-500ms blank screen al cargar | 🟢 MEDIA | Alta | Migrar a Vite (bundling pre-deploy) |
| 13 | **Sin streaming de IA** | User espera 5-30s con spinner | 🟢 MEDIA | Media | Edge Function con SSE. Frontend escucha tokens |
| 14 | **Sin auto-eval de calidad de output IA** | Calidad drift sin enterarnos | 🟢 BAJA | Alta | LLM-as-judge en background. Score por propuesta. Alert si < threshold |
| 15 | **Sin trash/undo** | Borrado accidental permanente | 🟢 MEDIA | Baja | Soft delete con `deletedAt`. Tab "Archivadas" en dashboard |
| 16 | **Versioning solo manual** | Si user no presiona "Guardar versión", se pierde estado pre-edit | 🟢 BAJA | Baja | Auto-snapshot al cambiar de status + al regenerar |
| 17 | **hydrateExistingProposal con seeds hardcoded en app.jsx** | Acoplamiento entre seed data y código | 🟢 BAJA | Baja | Mover a `data.js` o eliminar (servir desde KV) |
| 18 | **Window globals (NiuroX)** | Testing imposible sin DOM real | 🟢 MEDIA | Alta | Migrar a ES modules + import explícitos |
| 19 | **Health probe no llama Groq de verdad** | Si Groq devuelve 503, dashboard dice "Backend OK" | 🟢 BAJA | Baja | Hacer una llamada barata (`max_tokens: 5`) cada N minutos en health |

---

## 11. Roadmap de evolución

### Fase 1 — Estabilización (4-6 semanas)

**Objetivos:**
- Reducir bugs en producción a < 1/semana.
- Hacer refactors seguros con tests.
- Observabilidad básica.

**Entregables:**
1. **Tests**: Vitest configurado + Playwright. E2E del happy path (turbo + PDF + status change).
2. **TypeScript**: `tsconfig.json`, `types/proposal.d.ts`, `types/api.d.ts`. Builder.jsx → Builder.tsx primero.
3. **Migrar a Vite** (build step, tree-shaking, code splitting). Mantener static-site deploy.
4. **Sentry** frontend + backend. Vercel Analytics.
5. **Rate limiting** simple (60 req/min/IP) en `/api/full-generate`, `/api/refine`, `/api/generate`.
6. **DOMPurify** en render del summary/context.
7. **Sync de proposal-css.js ← proposal-template.css** automático (build script).
8. **Mobile responsive básico** (≥ 768px funciona).

**Riesgos:**
- Migrar a Vite puede romper el deploy. Mitigar con feature flag y deploy paralelo.
- TypeScript gradual va a ser lento. Aceptable: primero los types compartidos, luego archivo por archivo.

**Métricas:**
- p95 de generación < 8s.
- Error rate < 0.5% en endpoints.
- Test coverage > 60%.
- Lighthouse > 85.

### Fase 2 — Plataforma (8-12 semanas)

**Objetivos:**
- Multi-tenant.
- Billing.
- Onboarding self-serve.

**Entregables:**
1. **Multi-tenancy**: refactor de modelo. `Tenant`, `User`, `Customer` entities en KV (o migrar a Postgres / D1). Isolation por slug/link único por tenant — sin password, sin SSO.
2. **Onboarding flow**: el founder/operador crea el tenant con un slug → comparte link único con su equipo → cada miembro se auto-identifica al entrar (NamePrompt actual, persistido).
3. **Brand kit por tenant**: cada tenant define paleta, fuentes, voz Niuro custom.
4. **Stripe billing**: planes Free, Team, Business. Subscriptions + invoices (link de pago, no requiere auth).
5. **RBAC ligero**: owner / admin / editor / viewer (controlado desde panel del owner por nombre).
6. **Audit log** completo: `activities` table con quién hizo qué.
7. **Soft delete** + trash con restore.
8. **Versioning automático** al cambiar status + al regenerar.
9. **Custom domains** por tenant (`acme.cotizador.app`).

**Riesgos:**
- Migración de datos del modelo actual al nuevo. Mitigar con compat layer + cutover ventana.
- Stripe billing requiere compliance (tax, invoices, refunds). Aceptable con Stripe Tax + retención simple.

**Métricas:**
- 5+ tenants pagos.
- < 5min time-to-first-proposal en onboarding.
- < 1% churn mensual.

### Fase 3 — IA profunda (8-12 semanas)

**Objetivos:**
- Reducir time-to-proposal a < 3min.
- Memoria entre deals.
- Eval automático de calidad.

**Entregables:**
1. **Streaming SSE** en `/api/full-generate`. Frontend renderiza cards mientras llegan tokens.
2. **Memoria semántica**: vector DB (Upstash Vector). Embeddings de propuestas firmadas, customers, industrias. Cuando se genera, RAG de top-3 ejemplos similares.
3. **Agentes**:
   - Researcher: scrape de website + LinkedIn del cliente, genera contexto enriquecido.
   - Drafter: el current full-generate.
   - Reviewer: LLM-as-judge sobre el drafter output. Score 0-10. Si < 7, retry con feedback.
   - Editor: refine on-demand.
4. **Multi-template**: tenants pueden subir su propio template HTML/CSS + schema de secciones.
5. **A/B test de prompts** versionados. UI en settings/AI para crear / activar prompts.
6. **E-sign**: integración con DocuSign / DropboxSign para firmar PDFs.
7. **Webhook a HubSpot/Pipedrive**: status='sent' → crea deal, status='signed' → close-won.

**Riesgos:**
- Cost de IA puede explotar con streaming + agentes. Mitigar con plan upgrade a Groq paid + caching.
- Multi-template complica el schema. Mantener templates "verificados" curados.

**Métricas:**
- p50 time-to-proposal < 90s.
- Auto-eval score promedio > 8.0.
- 50%+ propuestas usan e-sign.

### Fase 4 — Enterprise (12-16 semanas)

**Objetivos:**
- Cerrar 3+ deals Enterprise.
- SOC2 Type 1.
- Integrations profundas.

**Entregables:**
1. **SOC2 Type 1**: audit, controls, policies. Vanta para automatizar.
2. **Custom integrations**: Slack notifications, Microsoft Teams, Salesforce, HubSpot full-sync.
3. **API pública**: REST + webhooks. Documentación con Mintlify / GitBook.
4. **White-label**: tenants Enterprise pueden quitar branding Niuro.
5. **Multi-region**: Vercel + KV en us-east, eu-west, sa-east1. Data residency.
6. **Audit log exportable**: CSV / JSON download.
7. **Permission boundaries**: workspaces dentro de tenants. Team-level visibility.
8. **Bulk operations**: import desde CSV, export en bulk.

**Riesgos:**
- SOC2 toma 6+ meses con buen partner. Iniciar Q1.
- White-label requiere unbundle de assets Niuro. Diseñar desde Phase 2.

**Métricas:**
- 3+ deals Enterprise activos.
- SOC2 audit pasado.
- 99.9% uptime.

---

## 12. Decisiones importantes tomadas

| Decisión | Por qué | Alternativas descartadas |
|---|---|---|
| **React via CDN + Babel in-browser** | Cero build, deploy en 5s | Vite + TS (descartado por overhead inicial); Next.js (descartado por complejidad y vendor lock) |
| **Vercel KV (Upstash Redis) como storage** | Free tier suficiente, latencia < 50ms, integración nativa con Vercel | Supabase Postgres (descartado por complejidad de schema); Cloudflare D1 (descartado por inmadurez); LocalStorage shared (descartado, no es multi-user real) |
| **Groq Llama 3.3 70B como LLM principal** | Free tier 30 req/min + 12k TPM, calidad editorial decente, latencia <8s | OpenAI GPT-4o (descartado por costo); Claude Sonnet (descartado por costo y free tier limitado); Together.ai (descartado por menor TPM en free) |
| **Auto-compression de transcripts largos con Llama 8B** | Free tier 70B tiene 12k TPM, las transcripciones reales suelen pegar el límite | Truncar transcripciones (descartado por pérdida de contexto); pedir al user que recorte (descartado por UX) |
| **Voz Niuro embedded en prompts + post-LLM sanitizer** | El LLM ignora reglas en 5-15% de los casos; sanitizer es safety net | Fine-tuning de un modelo custom (descartado por costo + drift); RAG-only (descartado por insuficiente para reglas de estilo) |
| **iframe srcDoc para preview en lugar de SSR** | Aislamiento del CSS del documento del CSS de la app | iframe con URL (descartado por requerir endpoint que sirva HTML); shadow DOM (descartado por compatibilidad con print) |
| **fitScript con zoom adaptive para PDF** | Print sin server-side PDF + cantidad de páginas garantizada | Puppeteer/Playwright server-side (descartado por complejidad + cold start lento); html2pdf.js (descartado por calidad pobre); react-pdf (descartado por divergencia con HTML preview) |
| **proposal-css.js como string JS gigante** | iframe srcDoc no carga `<link>` externo del padre por origen opaco | `<style>` inline (mismo concepto, igual deuda); CDN del CSS (descartado por cold start) |
| **URL pública sin login** | Decisión de producto confirmada: herramienta interna sin friction. Quien tenga el link entra. También aplica a la visión SaaS (multi-tenant por slug, sin password) | SSO/OAuth (descartado por fricción); password compartido (descartado por seguridad falsa); magic links (descartado por gating innecesario) |
| **Templates HTML como JS string en lugar de templates engine** | Sin build → no podemos usar Pug/Handlebars/EJS; el iframe srcDoc tampoco | Web Components (descartado por compatibilidad con print); React Server Components (descartado por no estar en static deploy) |
| **Identidad self-declared en LocalStorage** | Necesitamos atribuir propuestas a un nombre sin pedir password | Cookies firmadas (descartado por complejidad); IP-based (descartado por unreliable detrás de NAT) |
| **State management casero (useState + useMemo)** | App es pequeña, Redux/Zustand overkill | Redux Toolkit (descartado por overhead); Zustand (descartado, no era necesario); Context (descartado por re-renders) |
| **CSS vanilla con variables** | Cero deps, ergonómico para iterar rápido | Tailwind (descartado por curva en team no-frontend); CSS-in-JS (descartado por performance + DX); CSS Modules (descartado por incompat con build-less) |
| **Mode selector como step previo al builder** | Staff y Sprint divergen mucho en pricing/equipo/roadmap | Builder unificado con toggle (descartado, divergence es demasiado profunda); Wizards separados (descartado, demasiado fragmentado) |
| **Refine devuelve patch parcial** | El LLM puede sobreescribir todo si le mandamos full proposal. Patch es seguro. | Diff-based (descartado por complejidad); Full regenerate (descartado por costo + slow) |
| **Modal turbo con max 5k chars sugerido** | Free tier Groq + system prompt ya pesan ~3k tokens; transcripciones largas hacen 413 | Streaming chunks (descartado por complejidad); Limitar UI (rechazado, queremos que entren transcripciones reales de Granola) |

---

## 13. Lista de TODOs abiertos

### Crítico (bloquea producción real / SaaS)

- [ ] Setup de tests (Vitest + Playwright).
- [ ] Rate limiting en endpoints (Groq abuse protection).
- [ ] DOMPurify en render del summary/context (XSS).
- [ ] Migrar a TypeScript (al menos los types compartidos).
- [ ] PR #1 (`docs/handoff-readme`) está OPEN sin revisar.

### Alto (deuda técnica significativa)

- [ ] Script para sincronizar proposal-css.js ← proposal-template.css.
- [ ] Split de builder.jsx (1,735 líneas) en sub-componentes.
- [ ] Extraer constantes compartidas (`CLOSE_PROB`, `STATUS_COLORS`) a `js/constants.js`.
- [ ] Sentry / Datadog para observability.
- [ ] Vercel Analytics (web vitals).
- [ ] Cache-Control de JS/CSS a `max-age=60` (no `no-store`).
- [ ] Mobile responsive básico (≥ 768px).
- [ ] Streaming SSE en `/api/full-generate`.

### Medio (mejoras UX / DX)

- [ ] Soft delete + trash + restore.
- [ ] Auto-snapshot al cambiar status / regenerar.
- [ ] Onboarding tour first-time (intro.js o casero).
- [ ] Loading skeleton más fino en dashboard.
- [ ] Diff visual entre snapshots.
- [ ] Inline AI edit (selecciona texto en preview → "reescribe esto" → refine sobre selección).
- [ ] Multi-template (al menos 2 más: 1-pager exec summary, Discovery brief).
- [ ] Filter de country como tab principal del dashboard.
- [ ] Sort en analytics author table.
- [ ] Real-time presence (Vercel Edge + Pusher / Ably).

### Bajo (nice-to-have, no urgente)

- [ ] Atajos del builder en help modal `?`.
- [ ] Export Excel con todas las propuestas + filtros.
- [ ] Notes deal author display.
- [ ] Edit `proposal.team[].valueMain/valueAlt` desde builder UI.
- [ ] AVG ticket por industria en analytics.
- [ ] Brand kits custom (color picker en settings).
- [ ] Versionar prompts en settings/AI.
- [ ] Dark mode (LOL pero alguien lo va a pedir).

---

## 14. Riesgos futuros

### Riesgos de producto

| Riesgo | Probabilidad | Severidad | Mitigación |
|---|---|---|---|
| **Calidad de IA degrada** (Groq cambia modelo, Llama actualiza) | Alta | Alta | Auto-eval con LLM-as-judge. Benchmark suite con 10 propuestas gold-standard. CI que compara output vs expected |
| **Founders dejan de usarlo** (vuelven a Genspark) | Media | Alta | Onboarding excelente, asegurar que turbo siempre supera Genspark en calidad + velocidad |
| **Propuesta horrible en cliente real** (LLM inventa montos, stakeholders) | Media | Crítica | Checklist obligatorio, validación de pricing antes de export, voz Niuro hard rules |
| **Competidor copia features** | Alta | Media | Foco en voz + integración HubSpot/Slack + memoria entre deals (moat) |

### Riesgos de código

| Riesgo | Probabilidad | Severidad | Mitigación |
|---|---|---|---|
| **Refactor rompe auto-save** | Alta sin tests | Alta | Tests E2E del happy path antes de cualquier refactor grande |
| **proposal-css.js desincronizado** | Alta | Media | Build script + pre-commit hook |
| **Babel CDN se cae** | Baja | Crítica | Subir Babel/React local al deploy. Quitar dependencia de unpkg |
| **Groq cambia ToS / sube precio** | Media | Alta | Abstracción ya buena (OpenAI SDK). Tener fallback en Anthropic API |
| **Upstash KV se sobrelimita** | Media | Media | Monitor de quota. Plan paid si el equipo crece > 10 personas |
| **Race condition en auto-save** (2 users editando) | Alta | Media | Optimistic locking con `updatedAt` como token. Si server tiene updatedAt más reciente, rechaza el save |

### Riesgos de negocio

| Riesgo | Probabilidad | Severidad | Mitigación |
|---|---|---|---|
| **Tomás (único user heavy) deja de usarlo** | Baja | Crítica | Diversificar adopción. Hacer onboarding fácil para Marco / Larissa |
| **Open source competitor (GitHub trending)** | Media | Alta | Mover rápido a Phase 2 (multi-tenant + billing) antes de que existan alternativas |
| **Regulación de IA (EU AI Act)** | Alta a largo plazo | Media | Documentar uso de IA en cada propuesta. Disclaimer en PDF "generado con asistencia IA" |
| **PII en transcripciones** | Alta | Alta | Términos claros: "no pegues data sensible regulada". Eventualmente: enmascarar PII antes de enviar a Groq |

### Riesgos de escalabilidad

| Riesgo | Probabilidad | Severidad | Mitigación |
|---|---|---|---|
| **5,000+ propuestas en KV → list lenta** | Media | Alta | Paginación cursor-based. Migrar a Postgres con índices |
| **30 req/min Groq insuficiente** | Alta si crece equipo | Alta | Upgrade a paid Groq o multi-provider (Anthropic + Groq como fallback) |
| **proposal.transcript > 50KB → KV item gigante** | Media | Media | Comprimir o externalizar a S3 / R2 |
| **PDF rendering toma > 30s en propuestas con 8+ páginas** | Baja | Media | Optimizar fitScript. Considerar puppeteer server-side para casos enterprise |

---

## 15. Cómo continuar el proyecto

### Las primeras 20 acciones recomendadas

1. **Leer este documento entero. Luego leer README.md.** No saltes.
2. **Levantar el proyecto local**: `python3 -m http.server 5173` desde la raíz del repo, abrir `http://localhost:5173`. **Confirma que funciona.**
3. **Crear identidad en NamePrompt**. Notar que se persiste en LocalStorage.
4. **Abrir la propuesta seed `LocalShop`** (la más completa). Notar las cards, el blue-box, el pricing-box.
5. **Hacer un Cmd+P para verificar PDF print-ready**. Confirmar que sale en 5 páginas A4 sin cortes feos.
6. **Crear una propuesta nueva turbo**: pegar una transcripción ficticia de 1-2 párrafos (mínimo 80 chars). Ver cómo el IA llena todo.
7. **Confirmar que auto-save funciona**: editar el title, refrescar el browser, ver que el cambio persistió.
8. **Probar refine**: en el chat del builder, escribir "acorta el resumen". Ver que se reduce a < 100 palabras.
9. **Revisar `/api/health` en el browser**: `https://cotizador-niuro.vercel.app/api/health` debe devolver `ok: true, kv: true, groq: true`.
10. **Mirar el último PR mergeado (#10)** para entender el coding style + commit conventions de Tomás.
11. **Revisar el árbol de scripts en `index.html`** para entender el orden de carga.
12. **Leer `js/app.jsx` completo** (404 líneas, manejable). Es el mapa mental del estado global.
13. **Leer `api/_lib/llm.js` + `api/_lib/kv.js`** (240 líneas combinadas) para entender los helpers backend.
14. **Leer `api/full-generate.js`** entero (349 líneas). Es el endpoint más importante.
15. **Skim `js/builder.jsx`** (1,735 líneas). No leer linealmente. Buscar `handleGenerate`, `runTurboGenerate`, `handleRefine`, `forceSave`, `handleDownloadPDF`.
16. **Skim `js/dashboard.jsx`**. Buscar `const stats = useMemo` y entender los 6 KPIs.
17. **Abrir `styles/platform.css`** y hacer Cmd+F por "Dashboard Pro v2" para ver dónde empiezan los estilos del dashboard.
18. **Mirar PR #1 (open, `docs/handoff-readme`)** y decidir si mergear, cerrar, o refactorizar.
19. **Decidir si seguir con la roadmap (Phase 1 → estabilización)** o priorizar features nuevas. Esto depende de Tomás.
20. **Comunicarse con Tomás** vía Slack para alinear prioridades antes de empezar a tirar código.

### Preguntas a confirmar con Tomás antes de tocar código

1. ¿La prioridad es estabilizar (Phase 1) o construir features nuevas?
2. ¿Hay un cliente Enterprise potencial que justifique adelantar Phase 4?
3. ¿Cuál es el budget mensual aceptable para Groq paid + Vercel Pro + Upstash paid?
4. ¿Tomás está OK con migrar a Vite (perdería el "static site, cero build")?

---

## 16. Contexto operativo

### Repositorio

- **GitHub**: https://github.com/TommyNiuro/cotizador-niuro (privado).
- **Branch principal**: `main` (protected, requires PR).
- **Workflow**: `git checkout -b mejora/nombre-corto` → cambios → `gh pr create` → review → squash merge.
- **PRs hasta hoy**: 10 mergeados, 1 abierto (`docs/handoff-readme`).
- **Convenciones de commit**: tipo (`feat`, `fix`, `refactor`, `docs`, `ux`, `ui`, `chore`) + scope opcional + descripción.
- **Pre-commit hooks**: ninguno configurado. **[⚠]**
- **CI/CD**: solo Vercel auto-deploy en push a main + previews en PR. Sin GitHub Actions propios.

### Despliegue

- **Producción**: https://cotizador-niuro.vercel.app (Vercel TommyNiuro account, no `iam-4784`).
- **Preview**: cada PR genera un deploy preview automático.
- **Trigger manual**: `vercel --prod` (requiere login al account TommyNiuro).
- **Cuidado**: hay dos accounts Vercel históricamente. `iam-4784s-projects/cotizador-niuro-deploy` está BLOCKED. El bueno es `TommyNiuro/cotizador-niuro`. **[⚠]**
- **Custom domain**: cotizador-niuro.vercel.app (Vercel-managed, SSL automático).
- **Region**: default Vercel (us-east, sin override).

### Variables de entorno

Solo dos requeridas en producción:

| Var | Valor | Cómo obtener | Cuándo recrear |
|---|---|---|---|
| `GROQ_API_KEY` | `gsk_...` | https://console.groq.com (free, sin tarjeta) | Si key se rota / se pierde |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` (y compañía) | auto-inyectadas | Vercel Storage tab → Upstash Redis | Si se cambia la integración |

**Nota crítica**: si `GROQ_API_KEY` no está seteada, los endpoints `/api/full-generate`, `/api/refine`, `/api/generate`, `/api/parse`, `/api/scrape` devuelven 500. El frontend tiene fallbacks parciales pero la experiencia se degrada.

### Servicios externos

| Servicio | Plan actual | Lo que provee | Critical path? |
|---|---|---|---|
| **Vercel** | Hobby (free) | Hosting + serverless functions + KV integration | Sí |
| **Upstash Redis** | Free (500K cmds/mes) | KV storage de propuestas + settings | Sí |
| **Groq** | Free (30 req/min, 12k TPM) | LLM (Llama 3.3 70B + Llama 3.1 8B) | Sí (degraded fallback existe) |
| **Clearbit** | Free Logo API | Logos de clientes automáticos | No (fallback es upload manual) |
| **unpkg** | Free CDN | React + ReactDOM + Babel Standalone | Sí (fallback: subir local) |
| **Google Fonts** | Free | Fraunces, Host Grotesk, Inter, JetBrains Mono | Casi sí (degraded sin estas fuentes) |

### Dependencias (`package.json`)

Solo dos deps server-side:

```json
{
  "@vercel/kv": "^3.0.0",
  "openai": "^4.77.0"
}
```

Frontend deps via CDN (no npm).

### Restricciones operativas (importantes, persisten)

1. **No introducir build step** sin discutirlo. Babel in-browser es intencional.
2. **No usar paid APIs** que requieran tarjeta. Groq free tier es el único proveedor de IA.
3. **No push directo a main**. Siempre PR.
4. **No comitear secrets / API keys**.
5. **`uploads/`** carpeta está en gitignore (contiene propuestas reales con data sensible). Nunca subir.
6. **Responder en español al usuario** (regla del proyecto).
7. **Cuidar la voz Niuro** en TODO texto editorial nuevo.
8. **Print-ready siempre**: cualquier nuevo bloque visual lleva `break-inside: avoid; page-break-inside: avoid`.
9. **`Pendiente por confirmar`** como placeholder. Nunca datos inventados.
10. **Sin guion largo (—)** en texto que vaya al PDF. Usar puntos, comas, dos puntos.

---

## 17. Estado exacto del builder actual

### Editor (chat-based + turbo + inline edits)

**Componente**: `Builder` en `js/builder.jsx` (líneas 395-1735).

**Flujo del chat**:
- Steps Staff Aug: client_name → industry → country → role → transcript → pricing → notes → ready.
- Steps Sprint: client_name → industry → country → duration → start_date → transcript → pricing → notes → ready.
- En estado `ready`: el chat acepta instrucciones de refine.

**Inputs interactivos del builder**:
- `<textarea>` del chat con auto-resize.
- Quick reply chips por step (e.g. industria: "Fintech, Retail & Data, SaaS B2B, HealthTech").
- Inline title edit (click en cliente del topbar).
- PricingEditorModal (botón "Editar pricing").
- StatusModal (al cambiar status a sent/signed).
- TurboModal (textarea grande + opcional logo upload).
- VersionHistory dropdown.
- SaveVersionModal.

**State management del builder**: 30+ useState. **[⚠ complejidad alta]**

### Preview

**Componente**: iframe srcDoc dentro del Builder.

**Render**: `useMemo` recalcula `proposalHtml` en cada cambio de `proposal`. Pasa por `window.NiuroTemplates.renderDocumentStandalone(proposal, proposalCss)`.

**Zoom**: slider 50%-100% (default 70%).

**View modes**:
- `split` (default): chat 480px + preview 1fr.
- `half`: chat 50% + preview 50%.
- `full`: solo preview (chat oculto).
- `mod+shift+p` toggles `split ↔ full`.

**Página counter**: cuenta `<div class="page"` en el HTML. Muestra "X / Y páginas".

### IA en el builder

| Acción | Endpoint | UX |
|---|---|---|
| Step parsing | `/api/parse` | Cada step del chat parsea con Llama 8B (rápido). Si el user delega a la transcripción ("está ahí"), escala a Llama 70B con la transcripción incluida. |
| Generación completa (chat-based) | `/api/generate` | Click "Generar borrador" en topbar. Toma 5-20s. |
| Generación turbo | `/api/full-generate` | Modal turbo. Toma 10-30s. Single-shot completo. |
| Refine | `/api/refine` | Chat en estado `ready`. Devuelve patch parcial. Merge sobre proposal. |
| Auto-fix de checklist | `/api/refine` | Cada item del checklist tiene optional `refineInstruction`. Click → llama refine automático. |
| Scrape de URL | `/api/scrape` | Si el user pega URL en el step `role`, extrae info de la vacante. |
| Logo automático | `/api/client-logo` | Tras turbo, busca logo en Clearbit con el nombre + país. |

### PDF

**Mecanismo**: `handleDownloadPDF()` (`builder.jsx:1175-1211`).

1. Genera HTML completo.
2. Inyecta `<title>`, `fitScript`, `<meta filename>` en el `<head>`.
3. `window.open('', '_blank')` con el HTML.
4. La nueva pestaña ejecuta fitScript en `load`.
5. fitScript: itera cada `.page`, mide `scrollHeight`, si > 1010px aplica `zoom = 1010/scrollHeight`.
6. Espera `document.fonts.ready` para que las fuentes carguen.
7. `setTimeout 100ms → fitPages otra vez (porque fonts cambian altura) → setTimeout 200ms → window.print()`.
8. `afterprint` event → `window.close()`.

**Limitaciones**:
- Si user bloquea popups → toast de error.
- Filename del PDF queda a discreción del browser (suele ser `${tab.title}.pdf`).
- Sin opción de "descargar directo" sin print dialog.

### Checklist

**Componente**: drawer lateral derecho del builder (toggle con botón checklist en topbar).

**Generación**: `window.NiuroTemplates.generateChecklist(proposal)` itera por campos críticos:
- ¿Tiene client.name? client.industry? client.country?
- ¿Tiene transcript? notes?
- ¿Tiene pricing válido (monthlyMin o total)?
- ¿Generated?
- ¿Tiene summary con > 100 chars?
- ¿Roadmap tiene 4 tramos?
- ¿Risks tiene 4 cards con "Mitigación:" prefix?
- ¿Quedan placeholders `class="pending"`?

Cada item: `{ label, done, refineInstruction? }`.

**Estado**: useState local `checked: {[idx]: boolean}`. **No persiste**. **[⚠]**

### Autosave

Ya cubierto en sección 3. Resumen:
- 800ms debounced.
- Optimistic.
- Indicator pill en topbar.
- `skipFirstSaveRef` evita save on mount.

### UX del builder

| Aspecto | Estado | Comentarios |
|---|---|---|
| Layout | ✅ | 3 columnas: chat (480px) · preview (1fr) · checklist (380px, optional) |
| Topbar | ✅ | Back + crumb + title editable + status pill + saved indicator + actions |
| Topbar actions | ✅ | Checklist · Versión · Duplicar · Regenerar · HTML · PDF |
| Chat | ✅ | Auto-scroll a bottom. Auto-resize textarea. Quick reply chips. Greeting + initial question. |
| Refine in chat | ✅ | "Acorta el resumen", "agrega riesgo de presupuesto", etc. |
| Smart chips | ✅ | Banner en chat: "Completar campos pendientes / Destacar velocidad / Subir tono competitivo / etc." |
| Recommendations banner | ✅ | "Sin transcripción", "Sin pricing", "Draft viejo", "Muchos pendientes" |
| Preview zoom | ✅ | Slider 50-100% |
| View modes | ✅ | split / half / full toggle |
| Page counter | ✅ | "X / Y páginas" |
| Toasts | ✅ | Top-right, 3.5s timeout |
| Modal pricing | ✅ | Auto-calc de milestones (20% + 3 cuotas) |
| Modal status | ✅ | Pide fecha al marcar sent/signed |
| Version history | ✅ | Max 10 snapshots. Restore con confirm. |
| Inline title edit | ✅ | Click → input → blur saves |
| Logo upload | ✅ | Drag&drop + click. Validación 2MB + image/*. |

### Propuesta de evolución del builder

| Mejora | Prioridad | Estimación |
|---|---|---|
| Split en sub-componentes (ChatPanel, PreviewPanel, ChecklistPanel) | Alta | 2-3 días |
| Streaming SSE del refine y generate (ver tokens llegar) | Alta | 3-4 días |
| Inline AI edit (selecciona texto del preview → refine sobre selección) | Alta | 5-8 días |
| Diff visual entre snapshots | Media | 3 días |
| Real-time multi-user (presencia, cursor, conflict resolution) | Media | 8-12 días |
| PDF server-side (puppeteer) | Media | 2-3 días |
| Multi-template selector | Media | 5-7 días |
| Mobile UI (drawer en lugar de split) | Baja | 5-7 días |
| Voice input (Web Speech API) para transcribir mientras hablas | Baja | 2 días |

---

## 18. Estado exacto del dashboard actual

### Métricas (6 KPIs con sparklines)

Cubiertos en sección 4. Resumen:

| KPI | Cálculo | Sparkline |
|---|---|---|
| **Pipeline activo** | suma(USD) de status ∈ {draft, sent, in-review, negotiation} | 8 semanas, count |
| **Conversion rate** | signed90 / sent90 (últimos 90 días, mínimo 3 propuestas) | 8 semanas, signed count |
| **MRR activo** | suma(USD anualizado / 12) de staff-aug activas | 8 semanas, count staff-aug activas |
| **Avg ticket firmado** | signedUSD / signedCount | 8 semanas, signed count |
| **Win rate** | signed / (signed + lost) | 8 semanas, signed+lost count |
| **Esta semana** | count de propuestas tocadas en últimos 7 días | 8 semanas, total count |

Adicional: **Forecast ponderado** = suma(pipelineUSD × CLOSE_PROB[status] / 100). Mostrado como subtitle del KPI Pipeline.

### Filtros

**Filtros simples** (topbar):
- Búsqueda (client.name, industry, country, role, owner).
- Saved views: Todas, Mías, Pendientes esta semana, Sprints activos, Firmadas Q actual.

**Filtros avanzados** (drawer derecho):
- Estado del pipeline (7 checkboxes).
- Tipo de propuesta (Staff Aug, Sprint).
- Prioridad (Alta, Media, Baja, Sin asignar).
- Autor (auto-derivado de owners únicos).
- País (auto-derivado de countries únicas).

**Drill-down stats**: click en cualquier KPI filtra la tabla (`activeStat`).

**Active filter pills**: barra con chips de los filtros activos, click X para remover individual, "Limpiar todo" para reset.

### Actividad

**Activity Feed**: drawer derecho (botón "Actividad" en topbar).

**Eventos derivados** (no tracking real):
- `created` (de createdAt)
- `updated` (de updatedAt, si distinto de createdAt)
- `signed` (si status='signed', usa signedAt)
- `sent` (si status='sent', usa sentAt)

**Limit**: últimos 40 eventos. Sort por timestamp desc.

**Badge**: countLastDay en topbar muestra cuántos eventos en últimas 24h.

### Pipeline

**Estados** (7): draft, sent, in-review, negotiation, signed, lost, archived.

**Probabilidades de cierre**: 10 / 30 / 50 / 70 / 100 / 0 / 0.

**Colores**: amber / blue / indigo / purple / green / red / gray.

**Status badges**: dot + label en cada propuesta del listado.

**Probability badge**: si visibleCols.probability y status no es 0% ni 100%, muestra "X%" al lado del badge.

**Cambio de status**:
- Desde builder: dropdown en topbar.
- Desde dashboard: RowMenu (3 puntos en cada fila) → "Cambiar estado ›".

### Analytics (`/analytics`)

**Componente**: `Analytics` en `js/analytics.jsx` (556 líneas).

**Secciones** (reescritas en PR #10):

1. **KPI strip** (4 KPIs, font 30px bold):
   - Pipeline USD.
   - Win rate (color-coded: ≥60% verde, 30-59% amber, <30% rojo).
   - MRR USD.
   - Forecast ponderado.

2. **Period selector** (pills sobre fondo gris): 4 semanas / 3 meses / 6 meses / 12 meses / total.

3. **RevenueChart**: barras SVG con viewBox fijo 480×150. Mes/semana en X, USD en Y. Tooltip al hover.

4. **FunnelWithConversion**: barras horizontales por status. Muestra % de conversión entre etapas (e.g. "62% avanzaron" de sent a in-review).

5. **ModeSplit**: card con split bar Staff Aug vs Sprint + % grandes (26px).

6. **AuthorTable**: tabla con rank 00 + avatar 8px-radius + nombre + pipeline + firmadas + win rate. Sort por pipeline DESC hardcoded.

### Propuesta de evolución del dashboard

| Mejora | Prioridad | Estimación |
|---|---|---|
| Sort en author table del analytics | Alta | 1 hora |
| Filter de country como tab principal | Media | 2 horas |
| Drill-down period (last 30d, 90d, custom range) | Media | 1 día |
| Comparativa "esta semana vs pasada" en cada KPI | Media | 1 día |
| Export Excel con propuestas + filtros | Media | 2 días |
| Real-time updates (Vercel Edge + websocket) | Baja | 5+ días |
| Forecast con scenarios (best/likely/worst case) | Baja | 2 días |
| Heatmap de actividad por owner × week | Baja | 2 días |
| Tagging libre + filter por tags | Baja | 2 días |
| Custom views guardadas por usuario | Baja | 2 días |

---

## 19. Propuesta de arquitectura futura

### Frontend (Phase 2+)

```
┌────────────────────────────────────────────────────────┐
│ Vercel Edge (Static + Edge Functions)                  │
├────────────────────────────────────────────────────────┤
│                                                        │
│  Next.js 15 (App Router) + TypeScript + Tailwind v4    │
│  ├── /(marketing)/   ← landing, pricing, blog          │
│  ├── /(app)/         ← dashboard, builder, analytics   │
│  │                    (tenant slug en la URL)          │
│  └── /api/           ← server actions + route handlers │
│                                                        │
│  State: Zustand (global) + React Query (server state)  │
│  UI: Radix Primitives + shadcn/ui                      │
│  Forms: React Hook Form + Zod validation               │
│  Tables: TanStack Table (virtualized)                  │
│  Charts: Recharts + Tremor                             │
│  Editor: Tiptap (rich text en preview)                 │
│  PDF: react-pdf (server-side) o puppeteer              │
│                                                        │
└────────────────────────────────────────────────────────┘
```

### Backend (Phase 2+)

```
┌─────────────────────────────────────────────────────────┐
│ API Layer                                                │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  Hono + TypeScript (Edge runtime)                        │
│  Identidad: tenant slug en URL + self-declared name      │
│  Validation: Zod schemas                                 │
│  Rate limiting: Upstash Rate Limit (sliding window)      │
│                                                          │
└─────────────────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────────┐
│ Domain Services                                          │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ProposalService:  CRUD + permissions + version          │
│  AIService:        agents (researcher, drafter, ...)     │
│  CustomerService:  enrich, dedup, search                 │
│  AnalyticsService: aggregations, exports                 │
│  BillingService:   Stripe webhooks, subscription state   │
│  AuditService:     log all mutations                     │
│                                                          │
└─────────────────────────────────────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────────────────────┐
│ Persistence                                              │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  Supabase Postgres (RLS multi-tenant)                    │
│  ├── tenants, users, customers, proposals, snapshots     │
│  ├── activities (audit log)                              │
│  └── ai_prompts, templates                               │
│                                                          │
│  Upstash Redis (cache + rate limit + sessions)           │
│  Upstash Vector (semantic search de propuestas)          │
│  Vercel Blob (logos, attachments, exports)               │
│                                                          │
└─────────────────────────────────────────────────────────┘
```

### Eventos

```
EventBus (Inngest o Trigger.dev)
  ├── proposal.created       → audit, analytics
  ├── proposal.status.changed → webhooks (HubSpot, Slack)
  ├── proposal.signed         → e-sign trigger, Slack #wins
  ├── proposal.regenerated    → snapshot automático
  ├── ai.generation.requested → cost tracking
  ├── ai.generation.completed → quality eval (LLM-as-judge)
  └── user.invited            → email + onboarding
```

### IA (Phase 3+)

```
┌─────────────────────────────────────────────────────────┐
│  Multi-Agent Pipeline                                    │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  1. Researcher Agent                                     │
│     ├── Scrape website cliente                           │
│     ├── LinkedIn lookup                                  │
│     └── Context enrichment                               │
│                                                          │
│  2. Drafter Agent (current full-generate)                │
│     ├── Few-shot from KV (multi-shot)                    │
│     └── Streaming SSE                                    │
│                                                          │
│  3. Reviewer Agent (LLM-as-judge)                        │
│     ├── Score 0-10                                       │
│     ├── If < 7: retry with feedback                      │
│     └── Persist score in proposal metadata               │
│                                                          │
│  4. Editor Agent (refine on-demand)                      │
│     └── Inline edits sobre selección                     │
│                                                          │
└─────────────────────────────────────────────────────────┘

Vector DB: Upstash Vector con embeddings de
  - Cards firmadas
  - Customers (por industria, país, stack)
  - AIPrompts versionados

Models:
  - Primary: Groq Llama 3.3 70B (free + fast)
  - Fallback: Anthropic Claude Sonnet 4.5 (paid, calidad superior)
  - Embedding: text-embedding-3-small (OpenAI) o bge-large (Cohere)
```

### Persistencia

Migración propuesta:

```sql
-- Phase 2 cutover
CREATE TABLE tenants (id, slug, name, brand, voice, plan, ...);
CREATE TABLE users (id, tenant_id, email, name, role, ...);
CREATE TABLE customers (id, tenant_id, name, industry, ...);
CREATE TABLE proposals (id, tenant_id, customer_id, owner_user_id, ...);
CREATE TABLE snapshots (id, proposal_id, user_id, name, data jsonb, ...);
CREATE TABLE activities (id, tenant_id, user_id, type, payload, ...);
CREATE TABLE templates (id, tenant_id, name, schema, css, ...);
CREATE TABLE ai_prompts (id, tenant_id, name, version, content, ...);

-- RLS policies por tenant_id
ALTER TABLE proposals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON proposals
  USING (tenant_id = current_tenant_id());
```

### Workers (Phase 3+)

```
Inngest (o Trigger.dev) for:
  - PDF generation server-side (puppeteer in container)
  - Email sends (Resend or Postmark)
  - Webhook deliveries
  - Bulk imports (CSV → proposals)
  - Quality eval batch (cada noche, todas las propuestas con score < 7)
  - Auto-snapshots (cada hora si hubo cambios)
```

### Analytics (Phase 1+)

```
PostHog (self-hosted o cloud):
  - Product analytics: feature usage, funnels, retention
  - Session recording (sample)
  - Feature flags

Vercel Analytics:
  - Web Vitals (LCP, FID, CLS, INP)

Sentry:
  - Error tracking frontend + backend
  - Performance monitoring

Custom metric store (Upstash Redis counters):
  - Daily generation count
  - Daily refine count
  - Average generation latency
  - Groq quota usage
```

### Infraestructura (Phase 4+)

```
Multi-region (Vercel + Upstash):
  ├── us-east-1 (default, primary)
  ├── eu-west-1 (GDPR-friendly)
  └── sa-east-1 (LATAM latency)

Data residency:
  - Tenants Enterprise pueden elegir region.
  - Por defecto, us-east-1.

DR:
  - Postgres: daily backups + PITR
  - KV: replicación entre regions (Upstash Global)
  - Blob: replicated cross-region

Observability stack:
  - Vercel Logs + Logtail
  - Sentry
  - Datadog (Enterprise tier)
  - Status page público (status.cotizador.app)
```

---

## 20. Instrucciones para el próximo chat

### CONTINUAR DESDE AQUÍ

#### Qué NO romper

1. **El flujo turbo** (modal turbo → fullGenerate → save). Es el flujo más usado.
2. **La voz Niuro** en outputs de IA. Si cambias el system prompt, validá manualmente 3-5 propuestas reales.
3. **El PDF export con fitScript**. Hay 8+ fixes históricos para que las páginas no se corten. Tocar con extrema precaución.
4. **El auto-save**. Hay manejo cuidadoso de `skipFirstSaveRef`, optimistic update con `localId`, y reemplazo cuando el server devuelve la propuesta real. Romper esto significa propuestas duplicadas o pérdida de datos.
5. **El orden de carga en `index.html`**. Babel-standalone DEBE cargarse antes que cualquier `type="text/babel"`. Los scripts JS plain (data, fx, etc.) DEBEN cargarse antes que los JSX porque exponen globals que los JSX usan.
6. **`window.NiuroX` namespace**. Cambiar el nombre de un componente expuesto rompe el resto.
7. **`proposal-css.js` y `proposal-template.css`** deben permanecer sincronizados manualmente. Hay deuda aquí pero no inventes un build step sin discutirlo con Tomás.
8. **El URL público sin login**. Es decisión de producto confirmada. No agregues auth/SSO/passwords. La identidad es self-declared (LocalStorage `niuro_user_name`) y eso se mantiene incluso en la visión SaaS multi-tenant (isolation por slug, no por password).
9. **El stack sin build**. React + Babel via CDN es decisión consciente. Migrar a Vite es un cambio de Phase 1, no algo a hacer ad-hoc.
10. **La regla "responder en español al usuario"**.

#### Qué revisar primero

1. **`README.md`** (243 líneas) — overview oficial, decisiones de arquitectura, voz Niuro, deploy.
2. **`js/app.jsx`** (404 líneas) — root component, routing, estado global.
3. **`api/_lib/llm.js`** + **`api/_lib/kv.js`** — helpers de backend.
4. **`api/full-generate.js`** — el endpoint más complejo, vale la pena leerlo entero.
5. **PR #10** (`Analytics v3: rediseño visual completo`) — último PR mergeado, código de referencia del style actual.
6. **Este documento (HANDOFF_MASTER.md)** — para tener el mapa completo.

#### Cómo validar cambios

**Antes de hacer un PR:**

1. **Visual smoke test local**:
   ```bash
   cd cotizador-niuro-deploy && python3 -m http.server 5173
   # abrir localhost:5173
   ```
   - Verificar que el sidebar carga.
   - Verificar que el dashboard muestra seeds.
   - Abrir propuesta LocalShop y verificar que el preview renderiza completo (5 páginas).
   - Crear propuesta turbo con transcripción ficticia: verificar que IA llena cards.
   - Verificar que el PDF print sale en 5 páginas sin cortes.
   - Verificar que el auto-save indicator pasa por `idle → saving → saved`.

2. **Verificación de producción tras merge**:
   ```bash
   # Verificar que el deploy automático ocurrió
   curl -s https://cotizador-niuro.vercel.app/api/health | jq

   # Esperar respuesta: { ok: true, checks: { kv: true, groq: true, ... } }
   ```

3. **Verificación específica del feature tocado**:
   - Si tocaste `proposal-css.js`: bajar PDF de una propuesta y comparar visualmente.
   - Si tocaste un endpoint API: curl directo + verificar JSON shape.
   - Si tocaste el builder: hacer turbo + refine + status change + PDF, todo en una sesión.

#### Cómo mantener coherencia

1. **Voz Niuro**: cualquier texto NUEVO en el código que sea editorial (mensajes del bot, prompts, copy de UI) debe pasar la regla "founder a founder, tuteo, primera persona plural, sin guion largo, sin palabras prohibidas".

2. **Naming**:
   - JS variables: `camelCase`.
   - CSS classes: prefijo por sección. Dashboard usa nada / `prop-*`. Analytics usa `ac-*`. Team usa `tm-*`. Sidebar usa `sidebar-*`. Builder usa nada o ad-hoc. Continúa el prefijo existente. **No inventes prefijos nuevos sin razón.**
   - Endpoints API: `/api/{kebab-case}.js`.

3. **Commits**: tipo + scope + descripción cortita en español o inglés según contexto.
   ```
   feat(builder): inline AI edit sobre selección del preview
   fix(pdf): zoom adaptive cuando hay sólo 1 page
   refactor(dashboard): extrae CLOSE_PROB a constants.js
   docs(handoff): actualiza estado de PR #10
   ```

4. **PR descriptions**: usar el template de "Qué hace este PR" + "Cambios" + "Test plan". Mirar PR #9 o #10 como referencia.

5. **Antes de mergear**: revisar el preview de Vercel (link automático en el comentario del bot).

6. **Después de mergear**: verificar `cotizador-niuro.vercel.app` directamente con `curl` o browser.

#### Checklist final antes de cerrar el chat

- [ ] Cambios commiteados con mensaje descriptivo.
- [ ] PR creado con descripción + test plan.
- [ ] Preview Vercel verificado.
- [ ] PR mergeado a main vía GitHub.
- [ ] Producción (`cotizador-niuro.vercel.app`) verificada (curl o smoke test manual).
- [ ] Si tocaste un endpoint API: documentación actualizada en el header del archivo.
- [ ] Si agregaste una feature: README actualizado si aplica.
- [ ] Si introdujiste deuda nueva: agregada a la tabla de la sección 10 de este documento.

---

## Cierre

Este documento existe para que el próximo Claude (o el próximo ingeniero) pueda retomar exactamente desde aquí sin perder un día en hacer arqueología del código.

**Última actualización**: 2026-05-19.
**Último PR mergeado**: #10 (Analytics v3) + #9 (Team v2 con fixes del review).
**Estado**: producción estable, 6 seed proposals, KV + Groq operativos.
**Próximo hito sugerido**: Phase 1 — Estabilización (tests + TS + observability + rate limiting + DOMPurify).

Cualquier duda → preguntar a Tomás (tomas@niuro.io) o leer el código. El código es la fuente de verdad. Este documento es el mapa.

---

*Documento generado autónomamente por Claude basándose en lectura exhaustiva del repo. Marcadores: [H] = hecho verificado en código · [I] = inferencia razonable · [?] = hipótesis · [⚠] = deuda / riesgo / cuidado.*
