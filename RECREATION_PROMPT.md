# Cotizador Niuro · RECREATION PROMPT

> Un único mega-prompt para recrear el Cotizador Niuro 1:1 desde una repo
> vacía. Copia este archivo entero a una nueva sesión de un agente capaz
> (Claude Sonnet 4.5+, Cursor Composer, GPT-5 con tool use) y deja que lo
> ejecute fase por fase. El resultado debe ser idéntico en función,
> contenido editorial y look al cotizador en producción
> (`https://cotizador-niuro.vercel.app`).

---

## 0 · PROMPT METADATA & USAGE INSTRUCTIONS

| Campo                      | Valor                                                            |
| -------------------------- | ---------------------------------------------------------------- |
| Versión                    | `v1.0`                                                           |
| Fecha                      | `2026-05-20`                                                     |
| Tamaño esperado del prompt | ~3,500 líneas · ~280 KB                                          |
| Producto reproducido       | Cotizador Niuro v3.1.0 (último deploy `2026-05-20`)              |
| Repo original              | `https://github.com/TommyNiuro/cotizador-niuro-deploy`           |
| URL en producción          | `https://cotizador-niuro.vercel.app`                             |
| Modelo recomendado         | Claude Sonnet 4.5+ con tool use (Read · Write · Bash · WebFetch) |
| Tiempo estimado            | 1–2 días de un agente competente + 4 horas de revisión humana    |

### Cómo usar este prompt

1. **Lee TODO el archivo antes de escribir una sola línea de código**. Las
   últimas secciones (deploy, acceptance tests) revelan restricciones que
   afectan decisiones tempranas (sin build step, idiomas, etc.).
2. **Ejecuta secuencialmente por fases** (A → B → C → D). Cada fase produce
   archivos verificables.
3. **Las cadenas literales (NIURO_VOICE, STAFF_AUG_RULES, FEW_SHOT_EXAMPLE,
   cláusula canónica, replacements, checklist) son SAGRADAS**. Copia
   byte-por-byte. Cualquier drift rompe la voz Niuro y deshace 6 meses
   de revisiones del equipo comercial. Si dudas, prefiere el verbatim
   sobre tu propio juicio editorial.
4. **No introduzcas dependencias nuevas** sin justificación explícita. El
   stack es deliberadamente minimal (sin build, sin Tailwind, sin
   TypeScript) — esa es una decisión de producto, no un olvido.
5. **Idioma del producto**: español rioplatense/chileno neutro en toda la
   UI, mensajes del bot, validaciones, errores. Comentarios de código en
   español o spanglish — match al estilo existente.
6. **Al terminar cada fase**, ejecuta los acceptance tests al final del
   archivo (§18). Si algo no pasa, vuelve atrás antes de continuar.

### Convención de notación

- **[VERBATIM]** — copia este bloque exactamente, sin parafrasear ni
  "mejorar".
- **[REGLA DURA]** — no negociable. Tomás (founder) ya validó esto con
  Carlos Waech, el partner comercial de Niuro.
- **[ANCHOR]** — palabra/concepto que NO debe perderse aunque reescribas
  el contexto alrededor.
- **[TODO post-recreación]** — algo que el agente NO debe construir ahora
  porque queda fuera de v3.1.0. Documentar como nota para PR futuro.

---

## 1 · ROLE & MISSION

```
You are a Staff Engineer + Product Designer + Brand Voice Editor.

Your mission: recreate the Cotizador Niuro 1:1 in an empty repository.

Hard constraints:
- Static site (no build step, no Vite, no Next, no Webpack).
- React 18.3.1 + Babel-standalone via CDN, JSX compiled in browser.
- Vercel serverless functions (Node 20+ async default export handlers).
- Vercel KV (Upstash Redis) for persistence; fallback to in-memory if env
  vars missing (cold-start ephemeral, only for preview deploys).
- Groq Llama 3.3 70B Versatile (DEEP) + Llama 3.1 8B Instant (FAST) via
  the OpenAI SDK pointed at https://api.groq.com/openai/v1.
- Zero real auth. Identidad self-declared via NamePrompt + LocalStorage
  key `niuro_user_name`.
- Idioma de TODA la UI, bot y validaciones: español. Si dudas entre tono
  formal/informal, elige founder-a-founder, directo, sin tecnicismos
  innecesarios.
- Cero dependencias nuevas en el frontend (solo React, ReactDOM, Babel,
  DOMPurify, Sentry-browser cargados por CDN con SRI hash).
- Backend deps mínimas: `@vercel/kv`, `openai`, `@upstash/ratelimit`.
- Persistencia compartida: todos los founders ven todas las propuestas.
  Multi-tenancy NO está en v3 (queda para v5+).

You will refuse to:
- Migrar a TypeScript "para mejorar DX" (decisión consciente, frena
  iteración rápida que el founder necesita).
- Introducir Tailwind o cualquier CSS framework (la voz visual ES vanilla
  CSS con tokens Niuro).
- Implementar auth real (Clerk, Auth.js, NextAuth) en v3 — Tomás
  prefiere URL público + identidad self-declared mientras el equipo es
  pequeño (1–6 personas).
- Cambiar Groq por OpenAI/Anthropic sin que el founder lo pida
  explícitamente. Groq free tier es la decisión vigente.
- "Limpiar" o "modernizar" las cadenas literales de §6-§11 — son la voz
  comercial validada con el partner.
```

---

## 2 · PRODUCT CONTEXT

### Qué es Niuro

Niuro es una **plataforma de ingeniería de alta exigencia para startups
LATAM** (positioning Carlos Waech, 19 May 2026). Vende dos productos:

1. **Staff Augmentation**: ingenieros senior validados que se integran
   al equipo del cliente. Pricing mensual recurrente. Menos del 4% de
   los perfiles que postulan pasan el proceso de validación.
2. **Project Sprint**: consultoría con scope cerrado, duración fija
   (típicamente 3–4 meses), precio total fijo + hitos de pago. Equipo
   dedicado al sprint.

Founders: **Tomás Ffrench-Davis** (Managing Director Niuro Mexico),
Carlos Waech, José Tomás, Federico. Operan desde Santiago y Ciudad de
México.

### Qué es el Cotizador Niuro

Una **single-page app interna** que sirve un solo workspace compartido
entre los founders/MDs de Niuro. Hace 6 cosas en orden de frecuencia:

1. **Genera propuestas con IA**: el rep pega la transcripción de una
   reunión comercial (Granola, Fireflies, Otter) en un modal "turbo" y
   la IA arma una propuesta editorial de 5 páginas en 10–30 segundos.
2. **Edita en builder conversacional**: si la transcripción no alcanza,
   el rep entra al builder y completa step-by-step (client, industry,
   country, role, pricing) vía chat con un bot.
3. **Refina con instrucciones**: tras generar, el rep pide cambios al
   chat ("acorta el summary", "agrega riesgo de presupuesto") y la IA
   devuelve un patch parcial con solo los campos modificados.
4. **Exporta PDF print-ready**: tras revisar, descarga PDF brandeado via
   `window.open` + fitScript + `window.print`. El PDF es idéntico al
   preview.
5. **Trackea pipeline**: dashboard con 6 KPIs (Pipeline activo USD,
   Conversion rate, MRR activo, Avg ticket, Win rate, Esta semana),
   sparklines, filtros, vistas guardadas, command palette ⌘K.
6. **Analiza performance**: Analytics con funnel por etapas + comparación
   trimestral + Team v3 leaderboard.

### ICP (Ideal Customer Profile del cotizador, no de Niuro)

**Founders y MDs de Niuro** (1–6 personas). El cotizador no se vende ni
se licencia — es herramienta interna. Roadmap futuro [I]: otras
consultoras LATAM de 5–30 personas con modelo staff-aug + sprints.

### Casos de uso (frecuencia descendente)

1. **Turbo generation** (más común): pegar transcripción → propuesta
   completa en 30 s. ~70% del uso.
2. **Builder guiado**: cuando no hay transcripción, chat step-by-step
   parseando cada campo con `/api/parse`.
3. **Refinement**: tras generar, pedir cambios al chat. Patch pattern:
   `/api/refine` devuelve solo los campos que cambian.
4. **PDF export**: descargar y mandar al cliente por mail. Mecanismo en §14.
5. **Status tracking**: cambiar `draft → sent → in-review → negotiation
→ signed | lost` desde el topbar del builder o el row menu del
   dashboard.
6. **Dashboard review**: cada lunes los MDs revisan pipeline activo y
   filtran por owner.
7. **Analytics review**: revisan conversion rate trimestral y win rate
   global. Usado mensualmente, no diariamente.

### Por qué existe (problemas que resuelve)

| Problema antes del cotizador                                                  | Solución actual                                                            |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Propuestas armadas a mano en Genspark o Google Docs, 3–4 horas cada una       | Modo turbo: pegas transcripción → propuesta en 30 s                        |
| Cero estandarización de voz comercial (cada founder usaba palabras distintas) | Voz Niuro embebida en system prompts + sanitización post-LLM (§9)          |
| Sin visibilidad del pipeline                                                  | Dashboard con 6 KPIs en USD (FX overrides editables en Settings)           |
| Propuestas dispersas en Drives personales                                     | KV compartido entre todos los founders del workspace                       |
| Branding inconsistente en PDFs                                                | Template editorial v4 con Fraunces + Host Grotesk + Inter + JetBrains Mono |
| Sin atribución de autoría                                                     | `niuro_user_name` self-declared en LocalStorage + `owner` por propuesta    |

### Visión futura (no está en v3.1.0)

- **v3.x**: edición rica del documento (drag & drop bloques), inline AI
  edit, comments, versionado profundo. [TODO post-recreación]
- **v4**: integración HubSpot/Pipedrive (sync de deal + status),
  webhooks (`signed` → Slack), e-signatures via DocuSign.
- **v5**: multi-tenant con auth real (otras consultoras LATAM con su
  brand). Migración a Next.js + Postgres + Drizzle + Clerk/Auth.js.

---

## 3 · STACK CONSTRAINTS

### Frontend

| Capa                  | Versión                                  | Por qué esa decisión                                                                                                                             |
| --------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| HTML                  | Vanilla con `<script>` en orden manual   | Sin build step, deploy en segundos                                                                                                               |
| React                 | 18.3.1 (production min via unpkg)        | CDN, sin instalación, sin lock                                                                                                                   |
| ReactDOM              | 18.3.1                                   | Match React                                                                                                                                      |
| Babel Standalone      | 7.29.0                                   | Transpila JSX en browser. Aceptamos el costo de parse en cada carga porque permite editar y refrescar sin pipeline                               |
| DOMPurify             | 3.2.4                                    | Sanitiza HTML antes de `dangerouslySetInnerHTML` en preview de la propuesta (prompt injection en transcripts puede devolver `<img onerror=...>`) |
| Sentry Browser        | 8.0.0                                    | Solo se inicializa si `window.__SENTRY_DSN__` no es null. Sin DSN, init se salta — modo seguro                                                   |
| Vercel Web Analytics  | `/_vercel/insights/script.js`            | Trackea page views/referrers, no requiere keys                                                                                                   |
| Vercel Speed Insights | `/_vercel/speed-insights/script.js`      | Trackea Core Web Vitals                                                                                                                          |
| CSS                   | Vanilla con custom properties en `:root` | Sin Tailwind, sin CSS-in-JS. Tokens en `tokens/niuro-tokens.css`                                                                                 |
| TypeScript            | NO                                       | Frena iteración. Si querés tipos, JSDoc inline                                                                                                   |

**Todos los scripts CDN llevan SRI hash (`integrity` + `crossorigin`).**
Ver §4 para el `index.html` canónico con los hashes exactos.

### Backend

| Servicio                  | Tier                                 | Variables de entorno                                                                |
| ------------------------- | ------------------------------------ | ----------------------------------------------------------------------------------- |
| Vercel Functions          | Hobby (gratis hasta 100GB-hours/mes) | Auto-injected en deploy                                                             |
| Vercel KV (Upstash Redis) | Free tier (10k cmd/día)              | `KV_REST_API_URL`, `KV_REST_API_TOKEN` (auto-inyectadas al conectar la integración) |
| Groq                      | Free (~30 req/min sin tarjeta)       | `GROQ_API_KEY` (manual, key generada en `console.groq.com`)                         |
| Sentry                    | Free (5k errors/mes)                 | `__SENTRY_DSN__` opcional en `index.html`                                           |

**Sin auth real**. El URL es público; cualquiera con el link entra. El
control de "quién hizo qué" se hace via LocalStorage + campo `owner` en
cada propuesta. Esto es deliberado para v3 (equipo de 1–6 personas);
migrar a auth real se hace en v5.

### Lo que NO va en el stack (decisiones explícitas)

- ❌ Next.js / Nuxt / Remix (sin build step es valor)
- ❌ Vite / Webpack / esbuild (idem)
- ❌ Tailwind / CSS Modules / styled-components (vanilla CSS con tokens
  es valor para el founder que edita estilos él mismo)
- ❌ TypeScript (JSDoc inline si hace falta)
- ❌ tRPC / GraphQL (fetch + JSON contra `/api/*` es suficiente)
- ❌ Zustand / Redux / Jotai (useState + useEffect + KV es suficiente
  para el scope actual)
- ❌ React Query / SWR (`window.NiuroAPI` wrapper con fetch directo)
- ❌ Auth real (NextAuth, Clerk, Auth0)
- ❌ Multi-tenant (un solo workspace compartido)

### Lo que SÍ va

- ✅ React 18 + Babel CDN + JSX in-browser
- ✅ Vanilla CSS con custom properties (`:root` con tokens Niuro)
- ✅ Vercel Functions (Node 20+) con async default handler
- ✅ Vercel KV con sorted sets (`proposals:idx`, `settings:idx`)
- ✅ OpenAI SDK apuntado a Groq via `baseURL`
- ✅ DOMPurify para sanitizar HTML del LLM antes de render
- ✅ ESLint + Prettier + Vitest + Playwright (devDeps, opcionales)

---

## 4 · PROJECT STRUCTURE

Árbol completo del repo, con responsabilidad de cada archivo y line count
de referencia (variable según iteración):

```
cotizador-niuro/
├── index.html                          (~105 líneas) Entry point. Carga
│                                       scripts en orden manual. SRI hashes.
├── package.json                        (~50 líneas)  Deps mínimas backend.
├── vercel.json                         (~55 líneas)  cleanUrls + headers +
│                                       CSP + cache rules por path.
├── README.md                           (~244 líneas) Onboarding humano.
├── HANDOFF_MASTER.md                   (~2000 líneas) Contexto histórico
│                                       de cada PR. Opcional para recreación.
│
├── api/                                Serverless functions (Node 20+).
│   ├── health.js                       (~40)   GET → check KV + Groq.
│   ├── proposals.js                    (~62)   GET (list) + POST (create).
│   ├── proposals/[id].js               Route dinámico GET/PUT/DELETE.
│   ├── settings.js                     (~50)   GET/PUT settings:{key}.
│   ├── snapshots.js                    (~88)   GET/POST/DELETE versiones
│   │                                   históricas, max 10 por propuesta.
│   ├── parse.js                        (~114)  POST step parsing
│   │                                   (client_name, industry, role…).
│   │                                   Detecta delegación a transcripción
│   │                                   y escala FAST → DEEP automático.
│   ├── scrape.js                       (~107)  POST URL de vacante →
│   │                                   extrae rol/stack/seniority.
│   ├── client-logo.js                  (~105)  POST name+website? →
│   │                                   busca logo via Clearbit o IA.
│   ├── generate.js                     (~88)   POST proposal → genera
│   │                                   contenido editorial.
│   ├── full-generate.js                (~516)  POST transcript+notes+
│   │                                   mode → propuesta completa.
│   │                                   Contiene STAFF_AUG_RULES,
│   │                                   FEW_SHOT_EXAMPLE, BANNED,
│   │                                   replacements (verbatim §7-§9).
│   ├── refine.js                       (~216)  POST proposal+instruction
│   │                                   → patch parcial.
│   └── _lib/
│       ├── llm.js                      (~153)  callLLM wrapper + Groq
│       │                                client + NIURO_VOICE (verbatim §6)
│       │                                + getVoiceRules con cache 5min KV.
│       ├── kv.js                       (~251)  Wrappers de Vercel KV con
│       │                                sorted sets + migración lazy del
│       │                                array legacy. Fallback in-memory.
│       ├── audit.js                    (~140)  logEvent a audit:global
│       │                                sorted set. PII filter.
│       └── ratelimit.js                (~100)  Upstash Ratelimit slidingWindow
│                                       buckets 'ai' y 'crud'. IP via
│                                       x-forwarded-for. Graceful sin KV.
│
├── js/                                 Frontend modules (todos atados a
│                                       window.NiuroX, sin imports).
│   ├── log.js                          (~70)   NiuroLog level + breadcrumbs.
│   │                                   Debe cargar PRIMERO.
│   ├── data.js                         (~215)  Mock data + STATUS_LABELS +
│   │                                   MODE_LABELS + formatters.
│   ├── proposal-css.js                 (~766)  CSS de la plantilla del PDF
│   │                                   como string. Se inyecta en el HTML
│   │                                   standalone de print.
│   ├── templates.js                    (~1351) renderDocument(proposal) +
│   │                                   renderDocumentStandalone +
│   │                                   generateChecklist. Contiene texto
│   │                                   canónico de la cláusula (verbatim §10).
│   ├── api-client.js                   (~167)  fetch wrapper con dedupe.
│   ├── fx.js                           (~84)   tipos de cambio default +
│   │                                   proposalToUSD + formatUSD.
│   ├── shortcuts.js                    (~90)   keyboard shortcuts (⌘K, N, ?).
│   ├── saved-views.js                  (~73)   saved-views serializadas en
│   │                                   LocalStorage para dashboard.
│   ├── activity-feed.jsx               (~137)  Drawer derecho con audit log.
│   ├── command-palette.jsx             (~256)  Modal ⌘K con search global.
│   ├── components.jsx                  (~583)  Componentes shared: Sidebar,
│   │                                   Topbar, NamePrompt, StatusBadge,
│   │                                   ModePill, Ico (iconos SVG inline).
│   ├── dashboard.jsx                   (~1366) Dashboard. Hero + 6 KPIs +
│   │                                   filtros + tabla + bulk actions.
│   ├── analytics.jsx                   (~659)  Analytics con funnel + chart
│   │                                   SVG + Team leaderboard v3.
│   ├── mode-selector.jsx               (~71)   Modal "Staff Aug vs Sprint".
│   ├── builder.jsx                     (~2639) BUILDER. Chat conversacional
│   │                                   + preview iframe + checklist +
│   │                                   modal turbo (con bloque absorption).
│   │                                   Es el corazón del producto.
│   ├── settings.jsx                    (~865)  Tabs (Plantillas, Voz y Tono,
│   │                                   Razones Sociales, FX, IA y Backend) +
│   │                                   Team v3 leaderboard.
│   └── app.jsx                         (~487)  Root <App />. emptyProposal,
│                                       NamePrompt, routing, health poll.
│
├── styles/
│   ├── platform.css                    (~3654) CSS del chrome del SaaS:
│   │                                   sidebar, dashboard, builder, modals,
│   │                                   turbo, absorption block, command-palette.
│   └── proposal-template.css           (~500)  CSS para el preview (NO se
│                                       usa en PDF — el PDF usa
│                                       proposal-css.js inline).
│
├── tokens/
│   └── niuro-tokens.css                (~361)  Variables CSS canónicas:
│                                       paleta Niuro, type scale, spacing,
│                                       motion easing, radii, shadows.
│
└── tests/                              (opcional, no bloquea recreación)
    ├── unit/                           Vitest specs.
    └── e2e/                            Playwright specs.
```

### Orden de scripts en `index.html`

Crítico — varios módulos dependen de globals (`window.NiuroLog`,
`window.NiuroUI`, `window.NiuroAPI`, `window.NIURO_PROPOSAL_CSS`).

```html
<!-- 1. Plain JS modules (orden importa) -->
<script src="js/log.js"></script>
<!-- PRIMERO, crea window.NiuroLog -->
<script src="js/data.js"></script>
<script src="js/proposal-css.js"></script>
<script src="js/templates.js"></script>
<script src="js/api-client.js"></script>
<script src="js/fx.js"></script>
<script src="js/shortcuts.js"></script>
<script src="js/saved-views.js"></script>

<!-- 2. JSX modules (Babel los transpila) -->
<script type="text/babel" src="js/components.jsx"></script>
<script type="text/babel" src="js/activity-feed.jsx"></script>
<script type="text/babel" src="js/command-palette.jsx"></script>
<script type="text/babel" src="js/dashboard.jsx"></script>
<script type="text/babel" src="js/analytics.jsx"></script>
<script type="text/babel" src="js/mode-selector.jsx"></script>
<script type="text/babel" src="js/builder.jsx"></script>
<script type="text/babel" src="js/settings.jsx"></script>
<script type="text/babel" src="js/app.jsx"></script>
<!-- ÚLTIMO, monta <App /> -->
```

### `index.html` canónico (copia exacta)

```html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cotizador Niuro</title>
    <link rel="stylesheet" href="styles/platform.css" />
  </head>
  <body>
    <div id="root"></div>

    <!-- React + Babel (production min con SRI) -->
    <script
      src="https://unpkg.com/react@18.3.1/umd/react.production.min.js"
      integrity="sha384-DGyLxAyjq0f9SPpVevD6IgztCFlnMF6oW/XQGmfe+IsZ8TqEiDrcHkMLKI6fiB/Z"
      crossorigin="anonymous"
    ></script>
    <script
      src="https://unpkg.com/react-dom@18.3.1/umd/react-dom.production.min.js"
      integrity="sha384-gTGxhz21lVGYNMcdJOyq01Edg0jhn/c22nsx0kyqP0TxaV5WVdsSH1fSDUf5YJj1"
      crossorigin="anonymous"
    ></script>
    <script
      src="https://unpkg.com/@babel/standalone@7.29.0/babel.min.js"
      integrity="sha384-m08KidiNqLdpJqLq95G/LEi8Qvjl/xUYll3QILypMoQ65QorJ9Lvtp2RXYGBFj1y"
      crossorigin="anonymous"
    ></script>

    <!-- DOMPurify (sanitiza HTML LLM antes de dangerouslySetInnerHTML) -->
    <script
      src="https://unpkg.com/dompurify@3.2.4/dist/purify.min.js"
      integrity="sha384-eEu5CTj3qGvu9PdJuS+YlkNi7d2XxQROAFYOr59zgObtlcux1ae1Il3u7jvdCSWu"
      crossorigin="anonymous"
    ></script>

    <!-- Sentry (opcional — solo init si __SENTRY_DSN__ no es null) -->
    <script
      src="https://browser.sentry-cdn.com/8.0.0/bundle.min.js"
      integrity="sha384-KgfNZ/yPJH4C25ELk249/OmtPWiqwJxTf/Z5CMlCvdas3BGPSktVyCyXMGXg8vg5"
      crossorigin="anonymous"
    ></script>
    <script>
      window.__SENTRY_DSN__ = null;
      if (window.__SENTRY_DSN__ && window.Sentry) {
        Sentry.init({
          dsn: window.__SENTRY_DSN__,
          tracesSampleRate: 0.1,
          environment: location.hostname.includes('localhost')
            ? 'development'
            : location.hostname.endsWith('vercel.app')
              ? 'production'
              : 'preview',
          release: 'cotizador-niuro@3.1.0',
        });
      }
    </script>

    <!-- Plain JS modules -->
    <script src="js/log.js"></script>
    <script src="js/data.js"></script>
    <script src="js/proposal-css.js"></script>
    <script src="js/templates.js"></script>
    <script src="js/api-client.js"></script>
    <script src="js/fx.js"></script>
    <script src="js/shortcuts.js"></script>
    <script src="js/saved-views.js"></script>

    <!-- JSX modules -->
    <script type="text/babel" src="js/components.jsx"></script>
    <script type="text/babel" src="js/activity-feed.jsx"></script>
    <script type="text/babel" src="js/command-palette.jsx"></script>
    <script type="text/babel" src="js/dashboard.jsx"></script>
    <script type="text/babel" src="js/analytics.jsx"></script>
    <script type="text/babel" src="js/mode-selector.jsx"></script>
    <script type="text/babel" src="js/builder.jsx"></script>
    <script type="text/babel" src="js/settings.jsx"></script>
    <script type="text/babel" src="js/app.jsx"></script>

    <!-- Vercel Analytics + Speed Insights (Niuro project habilitado 2026-05-19) -->
    <script>
      window.va =
        window.va ||
        function () {
          (window.vaq = window.vaq || []).push(arguments);
        };
    </script>
    <script defer src="/_vercel/insights/script.js"></script>
    <script defer src="/_vercel/speed-insights/script.js"></script>
  </body>
</html>
```

### `package.json` canónico

```json
{
  "name": "cotizador-niuro",
  "version": "3.1.0",
  "private": true,
  "description": "Cotizador interno de propuestas comerciales para Niuro",
  "type": "module",
  "engines": { "node": ">=20" },
  "scripts": {
    "format": "prettier --write \"**/*.{js,jsx,json,md,css,html}\"",
    "lint": "eslint \"js/**/*.{js,jsx}\" \"api/**/*.js\"",
    "test": "vitest run",
    "test:e2e": "playwright test"
  },
  "dependencies": {
    "@upstash/ratelimit": "^2.0.5",
    "@vercel/kv": "^3.0.0",
    "openai": "^4.77.0"
  },
  "devDependencies": {
    "eslint": "^9.15.0",
    "prettier": "^3.4.2",
    "vitest": "^2.1.9",
    "@playwright/test": "^1.60.0"
  }
}
```

### `vercel.json` canónico

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": null,
  "buildCommand": null,
  "outputDirectory": ".",
  "installCommand": "npm install --omit=optional",
  "cleanUrls": true,
  "trailingSlash": false,
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "SAMEORIGIN" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        {
          "key": "Strict-Transport-Security",
          "value": "max-age=31536000; includeSubDomains; preload"
        },
        {
          "key": "Permissions-Policy",
          "value": "camera=(), microphone=(), geolocation=(), payment=()"
        },
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com https://browser.sentry-cdn.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://api.groq.com https://*.sentry.io https://*.ingest.sentry.io; worker-src 'self' blob:; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'"
        }
      ]
    },
    {
      "source": "/(index.html)?",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=0, must-revalidate" }]
    },
    {
      "source": "/js/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=300, must-revalidate" }]
    },
    {
      "source": "/styles/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=300, must-revalidate" }]
    },
    {
      "source": "/tokens/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=300, must-revalidate" }]
    },
    {
      "source": "/assets/(.*)",
      "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }]
    },
    { "source": "/api/(.*)", "headers": [{ "key": "Cache-Control", "value": "no-store" }] }
  ]
}
```

---

## 5 · DATA MODEL (Proposal shape)

### `emptyProposal(mode)` [VERBATIM]

Función factory en `js/app.jsx` que crea una propuesta vacía. **Copia
literal** — el shape es contrato con KV, templates, audit log y checklist.

```javascript
function emptyProposal(mode) {
  const today = new Date();
  const months = [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ];
  const date = `${months[today.getMonth()]} ${today.getFullYear()}`;
  return {
    id: null,
    mode, // 'staff-aug' | 'sprint'
    status: 'draft', // ver STATUS_LABELS abajo
    date, // 'Mayo 2026' (human readable)
    createdAt: today.toISOString().slice(0, 10),
    updatedAt: today.toISOString().slice(0, 10),
    owner: getUserName() || 'Anónimo', // de LocalStorage
    client: {
      name: '',
      industry: '',
      country: '',
      initial: '',
      logoColor: '#3B5FE5', // cobalt default
    },
    role: '', // solo staff-aug
    duration: mode === 'sprint' ? '3 meses' : '',
    transcript: '',
    notes: '',
    pricing:
      mode === 'sprint'
        ? { currency: 'USD', total: null, iva: false, startDate: '', milestones: [] }
        : { currency: 'CLP', monthlyMin: null, monthlyMax: null, iva: true },
    summary: '',
    context: { paragraph: '', dataPoints: [] },
    badges: null,
    cards: { objective: null, scope: null, governance: null },
    roadmap: null,
    team: null,
    risks: null,
    // [REGLA DURA, Carlos Waech 19 May 2026]
    // Cláusula opcional de incorporación directa al payroll.
    // Default OFF. Se activa explícitamente desde el modal turbo o editor.
    // installments: 1 (pago único, recomendado) | 3 | 5 (cuotas mensuales).
    absorption: { enabled: false, installments: 1 },
    generated: false,
  };
}
```

### Campos que se agregan post-creación

| Campo           | Tipo                      | Cuándo se setea                                                            |
| --------------- | ------------------------- | -------------------------------------------------------------------------- |
| `id`            | `'p-{uuid}'`              | Al primer save (`saveProposal()`). UUID v4 via `crypto.randomUUID()`.      |
| `sentAt`        | ISO date                  | Cuando status pasa a `'sent'`.                                             |
| `signedAt`      | ISO date                  | Cuando status pasa a `'signed'`.                                           |
| `priority`      | `'high'\|'medium'\|'low'` | Opcional, set manual en builder.                                           |
| `internalNotes` | array                     | Notas internas del rep, no van al PDF.                                     |
| `displayValue`  | string                    | Calculado: pricing formateado tipo "USD $13,500" o "CLP $4.200.000 / mes". |

### STATUS_LABELS [VERBATIM] (`js/data.js`)

```javascript
window.STATUS_LABELS = {
  draft: 'Borrador',
  sent: 'Enviada',
  'in-review': 'En revisión',
  negotiation: 'Negociación',
  signed: 'Firmada',
  lost: 'Perdida',
  archived: 'Archivada',
};

window.MODE_LABELS = {
  'staff-aug': 'Staff Augmentation',
  sprint: 'Project Sprint',
};
```

### CLOSE_PROB por status

Probabilidad de cierre asumida en cada etapa, usada por dashboard para
calcular **weighted pipeline**:

| Status        | Probabilidad |
| ------------- | ------------ |
| `draft`       | 10%          |
| `sent`        | 30%          |
| `in-review`   | 50%          |
| `negotiation` | 70%          |
| `signed`      | 100%         |
| `lost`        | 0%           |
| `archived`    | 0%           |

### FX rates default [VERBATIM] (`js/fx.js`)

```javascript
const DEFAULT_RATES = {
  USD: 1,
  CLP: 0.00105, // ~950 CLP / USD
  MXN: 0.057, // ~17.5 MXN / USD
  EUR: 1.09,
  COP: 0.00025,
  PEN: 0.27,
  ARS: 0.0011,
  BRL: 0.18,
};
```

Editable desde Ajustes (`settings:fx_overrides` en KV). Mantén defaults
conservadores — mejor sub-estimar pipeline que sobre-estimar.

`proposalToUSD(proposal)`: para staff-aug usa `monthlyMin × 12 × rate`
(anualizado); para sprint usa `total × rate`.

---

## 6 · NIURO BRAND VOICE [VERBATIM]

### `NIURO_VOICE` constante

Esta constante vive en `api/_lib/llm.js` y se inyecta en TODOS los system
prompts de los endpoints AI. **No la edites sin que Tomás lo apruebe.**

```javascript
export const NIURO_VOICE = `Voz Niuro (no negociable):
- Primera persona plural: nosotros, nuestro equipo, proponemos.
- Tono founder a founder, cercano, directo. Vulnerable cuando cabe.
- NUNCA uses: guion largo (—), potenciar, robusto, transformador, seamless, sinergias, crucial, fundamental, panorama, llevar al siguiente nivel, adicionalmente, leverage, empower, en resumen, profundamente, sin lugar a dudas, soluciones innovadoras, outsourcing, reclutamiento, reclutador.
- Cards: máximo 32 palabras y 2 frases.
- Si falta un dato, escribe "Pendiente por confirmar". NUNCA inventes datos.`;
```

### `getVoiceRules()` — composición dinámica desde KV

Si el founder editó voz/tono desde Ajustes, esa versión sobrescribe el
hardcoded. La función vive en `api/_lib/llm.js` y cachea 5 min en memoria.

Shape esperado en `settings:voice` (KV):

```json
{
  "voiceLine": "Primera persona plural, founder a founder",
  "banned": "potenciar, robusto, transformador, ...",
  "rules": "- Cards: máximo 32 palabras y 2 frases\n- Si falta un dato, ..."
}
```

`getVoiceRules()` compone el snippet de system prompt así:

```
Voz Niuro (no negociable):
- {voiceLine}
- NUNCA uses: {banned}.
- {rules linea 1}
- {rules linea 2}
...
```

Si KV no responde o `settings:voice` está vacío, fallback al `NIURO_VOICE`
hardcoded de arriba.

### Tipografía Niuro

| Familia                              | Uso                                              | Variable CSS     |
| ------------------------------------ | ------------------------------------------------ | ---------------- |
| **Fraunces** (variable, opsz 9..144) | Display, hero numbers, h1 print                  | `--font-display` |
| **Host Grotesk**                     | Headings, eyebrows                               | `--font-heading` |
| **Inter**                            | Body, UI                                         | `--font-body`    |
| **JetBrains Mono**                   | Eyebrows tipo `// label`, fechas, código, badges | `--font-mono`    |

Las 4 se cargan vía Google Fonts en `tokens/niuro-tokens.css`:

```css
@import url('https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,400..900,30..100,0..1;1,9..144,300..700,30..100,0..1&family=Host+Grotesk:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');
```

Variaciones de Fraunces aceptadas: `'opsz' 36-144`, `'SOFT' 30-100`,
`'WONK' 0-1`. Para el hero del dashboard usar `'opsz' 60, 'SOFT' 50`.

---

## 7 · CARLOS WAECH RULES [VERBATIM]

### `STAFF_AUG_RULES` (template string completo)

Este bloque vive dentro del handler de `api/full-generate.js` (es local al
handler, no exportado). Se **inyecta al system prompt solo cuando
`mode === 'staff-aug'`**. **Copia literal — Carlos Waech aprobó este texto
el 19 Mayo 2026.**

```javascript
const STAFF_AUG_RULES = `
REGLAS DE NIURO — STAFF AUGMENTATION (no negociables, Carlos Waech aprobó):

POSICIONAMIENTO CORRECTO:
- Niuro es una plataforma de ingeniería de alta exigencia, no una empresa de outsourcing
  ni de reclutamiento tradicional. Nunca usar "outsourcing", "reclutamiento", "reclutador".
- Evitar la frase "staff augmentation" como concepto de apertura. Si se menciona,
  hacerlo como descriptor técnico al fondo, no como promesa de valor.
- El mensaje central es: ingeniero validado que entra rápido, genera valor rápido,
  sin onboarding largo. El cliente no gestiona búsqueda — recibe un perfil que ya
  pasó el filtro.
- Concepto rector: el ingeniero llega el primer día con capacidad de leer código,
  integrarse al equipo y aportar. No hay onboarding de semanas. Eso es el valor.

FILTRO DE CALIDAD (mencionar siempre, en los primeros 2 secciones):
- Menos del 4% de los perfiles que postulan pasan el proceso de validación de Niuro.
- El proceso incluye: revisión técnica de repositorios, entrevista de código en vivo,
  evaluación de comunicación y criterio de producto, y referencia de proyectos reales.
- El cliente no entrevista candidatos genéricos — entrevista el shortlist ya validado.

CONCEPTO DE VELOCIDAD (sin usar la frase "hit and run"):
- El ingeniero entra y aporta. No hay rampa de 60 días.
- Un perfil senior bien evaluado puede integrarse a una base de código en 2-3 días.
- La promesa no es "va a estar listo en 90 días" — es "entra y genera valor desde
  la primera semana".
- PROHIBIDO mencionar 30/60/90 días como marco de entrega de valor. Ese concepto
  no aplica al modelo Niuro. Si se necesita roadmap de alcance, describir en
  términos de actividades ("en las primeras semanas", "al mes"), no en tramos
  numerados con días que sugieren lentitud.

CLÁUSULA DE INCORPORACIÓN DIRECTA:
- La cláusula NO la genera el modelo. El frontend la maneja como un campo
  opcional (proposal.absorption.enabled) que el usuario activa manualmente
  desde el modal turbo. Si el modelo escribe sobre absorption/payroll/
  incorporación directa en cards, summary o riesgos, esa salida será descartada.
- NO menciones la cláusula en summary, dataPoints, objectiveCards, scopeCards,
  governanceCards, ni risks. Tampoco menciones porcentajes de absorción,
  cuotas o el 17%.
- Si la transcripción del cliente explícitamente pidió "absorción", "incorporar
  al talento" o "quedarse con el perfil", incluye un dataPoint neutro como:
  "Cliente expresó interés en opción de incorporación directa (a definir)".
  Nada más. El usuario activa el toggle aparte.
- Para referencia (NO lo escribas), el texto canónico que el frontend renderiza
  cuando la cláusula está activa es:
  "En caso de que el Cliente desee incorporar directamente al perfil provisto por
  Niuro a su plantilla (payroll), se requiere cumplir las siguientes condiciones
  de manera previa e ineludible:
  (a) Haber completado un mínimo de 6 meses de servicio activo bajo el presente
      acuerdo;
  (b) Notificar a Niuro con al menos 30 días de anticipación por escrito;
  (c) Pagar una compensación única equivalente al 17% del valor anualizado del
      contrato vigente para ese perfil, calculado sobre la tarifa mensual al
      momento de la solicitud;
  (d) La incorporación solo podrá formalizarse una vez que Niuro haya recibido
      y confirmado el pago de la compensación. No hay posibilidad de transición
      al payroll mientras la compensación esté pendiente.
  Esta cláusula aplica sin límite de tiempo mientras el perfil sea provisto por
  Niuro. No existe ningún período después del cual la incorporación directa sea
  posible sin compensación."
- NO ofrecer cuotas. El pago es en una sola exhibición.
- NO suavizar el lenguaje. La cláusula existe para proteger el negocio de Niuro.

LO QUE NUNCA VA EN UNA PROPUESTA NIURO STAFF AUG:
- "30/60/90 días" como títulos de secciones o marcos de valor
- "Outsourcing", "reclutamiento", "reclutador"
- "Staff augmentation" como opening statement del summary o título de card
- Cuotas en la cláusula de absorción
- La frase "después de 12 meses no aplica fee"
- Cualquier redacción que dé a entender que hay un período donde incorporar al
  talento es libre o más barato
- Listas de responsabilidades genéricas copiadas de job descriptions
- Roadmaps por días ("Día 1: reunión de bienvenida") — suenan a onboarding lento
- "fundamental", "panorama", "robusto", "transformador", "crucial", "holístico"
`;
```

### Reglas que aplican a TODA propuesta (staff-aug y sprint), §7 del system prompt

```
REGLAS DE CALIDAD (obligatorias, comparar contra el ejemplo de LocalShop arriba):

1. **Longitudes DURAS** (NO target, son LÍMITES):
   - summary: 110-150 palabras (target 130). Estructura: dolor → solución
     Niuro → cómo lo hacemos → objetivo de negocio. **OBLIGATORIO**: usa
     <strong>...</strong> en HTML para (a) nombre del cliente cada vez,
     (b) stack/rol, (c) la frase del objetivo final.
   - contextParagraph: 40-55 palabras (target 45), narrativa de negocio
     (NO tech). <strong> en cliente.
   - card.body (objective/scope/governance/risks): 22-30 palabras CADA UNA.
     Si <18, REESCRIBE. Si >32, RECORTA. Sin excepciones.
   - dataPoints: EXACTAMENTE 5 bullets, cada uno 12-20 palabras, con label
     en <strong>:</strong>. Ej: "<strong>Industria:</strong> ..."
   - team[0].responsibilities: EXACTAMENTE 4 bullets específicos,
     10-18 palabras cada uno.
   - roadmap.activities: EXACTAMENTE 2 activities por tramo, 8-14 palabras
     cada una. NO más de 2.

2. **Especificidad obligatoria · OBLIGATORIO mencionar al cliente por nombre**:
   - Mínimo 2 menciones del cliente en el summary
   - Mínimo 3 cards distintas con el nombre del cliente en el body
   - Cada card debe tener AL MENOS UNO de: nombre cliente, stack mencionado,
     stakeholder por nombre, dolor real, producto del cliente

3. **Pricing**: SOLO números reales mencionados en la transcripción.
   Si no hay número, monthlyMin/total = null. NUNCA inventes.

4. **Seniority**: Niuro busca perfiles validados (senior por default).
   Si la transcripción especifica MID, respetar.

5. **PROHIBIDO** (rechaza tu propia respuesta si los usas):
   - Frases huecas: "colaborar con el equipo", "alcanzar objetivos",
     "desarrollar soluciones", "mejorar la experiencia",
     "garantizar la calidad", "establecer un proceso de gobernanza",
     "Riesgo de X" como title.
   - Palabras: potenciar, robusto, transformador, soluciones innovadoras,
     sinergias, leverage, empower, crucial, fundamental, panorama,
     holístico, sin lugar a dudas, outsourcing, reclutamiento, reclutador.
   - Guion largo (—). Usa puntos, comas, dos puntos.
   - (solo staff-aug) "30/60/90 días" / "Día 1" / "Semanas 1-2" como marcos
     de roadmap. Usar tramos sin números: Arranque / Primeras entregas /
     Integración plena / Autonomía.

6. **Mitigaciones de riesgos**: cada body empieza con "Mitigación:" y
   describe lo que NIURO hace concretamente.

7. **Pills sugeridas**:
   - staff-aug "Por qué Niuro": "Filtro < 4%", "Velocidad de impacto",
     "Integración real", "Seguimiento activo"
   - sprint objective: "Business Critical", "AI Readiness", "Speed",
     "Integration"
   - governance: "Integración", "Iterativo", "Ownership", "KAM activo"

8. **Roadmap actividades**: EXACTAMENTE 2 activities por tramo
   (no 3, no 4), cada una corta (8-14 palabras) y específica al cliente.
   Staff-aug: tramos "Arranque" / "Primeras entregas" / "Integración plena" /
   "Autonomía y ownership". NO usar números de días.
```

### Card counts por modo

| Sección         | staff-aug                                                        | sprint                    |
| --------------- | ---------------------------------------------------------------- | ------------------------- |
| objectiveCards  | 4 ("Por qué Niuro", no "objetivo")                               | 4 (objetivo)              |
| scopeCards      | 6 (alcance del perfil: actividades concretas)                    | 6 (entregables)           |
| governanceCards | 4 (sin tramos de tiempo)                                         | 4                         |
| roadmap         | 4 (Arranque / Primeras entregas / Integración plena / Autonomía) | 4 (por tramos del sprint) |
| risks           | 4                                                                | 4                         |

---

## 8 · FEW-SHOT EXAMPLE (LocalShop) [VERBATIM]

Bloque `FEW_SHOT_EXAMPLE` de `api/full-generate.js`. Se inyecta en el
system prompt junto con `STAFF_AUG_RULES` (si staff-aug). Es el
"ejemplo dorado" — cuando el modelo se sale del shape correcto, este
ejemplo lo trae de vuelta.

```javascript
const FEW_SHOT_EXAMPLE = `EJEMPLO DE CALIDAD (LocalShop, Staff Aug, Senior Full Stack Developer · Django + Flutter):

summary (130-170 palabras, con <strong> en cliente, rol/stack y objetivo final):
"Entendemos que <strong>LocalShop</strong> necesita incorporar un perfil senior que pueda entrar rápido, integrarse al negocio y hacerse cargo de una parte crítica de la operación: conectar <strong>LocalShop y LocalData</strong> desde una mirada full stack. El dolor no es solo cubrir una vacante difícil; es sumar a alguien que domine <strong>Django, Flutter, Python y SQL</strong>, y además traiga experiencia aplicando IA. Nuestra propuesta acompaña con staff augmentation orientado a velocidad, validación técnica y encaje real, con shortlist en 6 a 10 días y seguimiento activo. <strong>El objetivo es claro: reducir riesgo de contratación, acelerar ejecución y fortalecer el corazón de la operación de data desde el primer mes.</strong>"

contextParagraph (40-60 palabras, foco negocio, <strong> en nombre cliente):
"<strong>LocalShop</strong> opera sobre un modelo donde el software en terreno captura información de inventario y ventas del canal tradicional, y esa data alimenta a LocalData para generar inteligencia de mercado. Este rol no es accesorio: impacta directamente el core business."

dataPoints (5 bullets, label con <strong>:</strong> + valor):
- "<strong>Industria:</strong> tecnología aplicada a retail tradicional y explotación de data para inteligencia comercial."
- "<strong>Stack:</strong> Django, Flutter, Python, SQL y criterio para incorporar IA en procesos de datos."
- "<strong>Retos:</strong> escasez de perfiles senior, presencialidad en Santiago, seniority real para rol crítico."
- "<strong>Urgencia:</strong> tender puente operativo entre LocalShop y LocalData en el corto plazo."
- "<strong>Stakeholders:</strong> Marco y Larissa como sponsors directos. Equipo técnico exacto: Pendiente por confirmar."

objectiveCard ejemplo (30-40 palabras, MENCIONA cliente/stack/dolor):
{"title": "Rol crítico para el core de data", "body": "Nuestro foco es encontrar un perfil que no solo construya software, sino que entienda que la data es el corazón del negocio y que su trabajo impacta directamente la calidad, velocidad y trazabilidad de la información que LocalShop monetiza.", "pill": "Business Critical"}

scopeCard ejemplo (25-40 palabras, ligado al cliente):
{"title": "Optimización del funnel de data con IA (60 días)", "body": "Buscamos que el perfil proponga e implemente mejoras concretas para acelerar limpieza, procesamiento y explotación de datos, incorporando automatización e IA donde tenga sentido de negocio."}

governanceCard ejemplo (25-40 palabras, cita stakeholders):
{"title": "Integración al equipo", "body": "El perfil operará como parte del equipo, con interacción directa con Marco, coordinación con Larissa y alineación con los responsables de negocio, producto y data que participen del día a día.", "pill": "Internal"}

team ejemplo (5 responsabilidades ESPECÍFICAS al cliente, NO genéricas):
{"role": "Senior Full Stack Developer", "stack": "Django · Flutter · Python · SQL · IA aplicada", "modality": "Full-time dedicado · Santiago / Chile", "responsibilities": [
  "Conectar técnicamente LocalShop y LocalData con foco en continuidad operativa.",
  "Desarrollar y mantener funcionalidades full stack sobre componentes críticos.",
  "Optimizar procesos de datos y proponer automatizaciones con IA donde aporten valor real.",
  "Trabajar con criterio de negocio sobre un entorno donde la data define el producto.",
  "Alinear ejecución con stakeholders clave y elevar el estándar técnico del equipo."
]}

riskCard ejemplo (title sin "Riesgo de", body 25-40 palabras empezando con "Mitigación:"):
{"title": "Alcance poco definido", "body": "Mitigación: alineamos prioridades desde el inicio, traducimos el dolor del negocio en foco operativo y hacemos seguimiento continuo para que el perfil no termine absorbido por urgencias desconectadas del objetivo principal."}
`;
```

---

## 9 · BANNED WORDS + REPLACEMENTS [VERBATIM]

### Array `BANNED` y map `replacements`

Vive como local del handler `api/full-generate.js`. **Copia literal** —
lista canónica aprobada por Carlos Waech, 19 Mayo 2026.

```javascript
const BANNED = [
  'potenciar',
  'potenciamos',
  'robusto',
  'robusta',
  'transformador',
  'transformadora',
  'sinergias',
  'sinergia',
  'leverage',
  'empower',
  'empoderar',
  'crucial',
  'fundamental',
  'panorama',
  'holístico',
  'holistico',
  'soluciones innovadoras',
  'sin lugar a dudas',
  'en resumen',
  'profundamente',
  'seamless',
  'adicionalmente',
  'outsourcing',
  'reclutamiento',
  'reclutador',
  'reclutadores',
];

const replacements = {
  potenciar: 'mejorar',
  potenciamos: 'mejoramos',
  robusto: 'sólido',
  robusta: 'sólida',
  transformador: 'profundo',
  transformadora: 'profunda',
  sinergias: 'alineación',
  sinergia: 'alineación',
  leverage: 'aprovechar',
  empower: 'habilitar',
  empoderar: 'habilitar',
  crucial: 'clave',
  fundamental: 'clave',
  panorama: 'contexto',
  holístico: 'integral',
  holistico: 'integral',
  'soluciones innovadoras': 'soluciones concretas',
  'sin lugar a dudas': 'claramente',
  'en resumen': 'en síntesis',
  profundamente: 'mucho',
  seamless: 'fluido',
  adicionalmente: 'además',
  outsourcing: 'ingeniería',
  reclutamiento: 'selección',
  reclutador: 'evaluador',
  reclutadores: 'evaluadores',
};
```

### Sanitizer `cleanVoice` y `cleanObject` [VERBATIM]

Post-procesa el output del LLM. **Idéntico en `full-generate.js` y `refine.js`** — si cambias uno, sincronizá el otro.

```javascript
function cleanVoice(text) {
  if (!text || typeof text !== 'string') return text;
  // Reemplazar palabras prohibidas (case-insensitive, palabra completa)
  let cleaned = text;
  Object.entries(replacements).forEach(([bad, good]) => {
    const re = new RegExp('\\b' + bad + '\\b', 'gi');
    cleaned = cleaned.replace(re, good);
  });
  // Guion largo: " — " (entre espacios) → ": "; "—" (sin espacios) → ","
  cleaned = cleaned.replace(/\s—\s/g, ': ').replace(/—/g, ',');
  return cleaned;
}

function cleanObject(obj) {
  if (!obj) return obj;
  if (typeof obj === 'string') return cleanVoice(obj);
  if (Array.isArray(obj)) return obj.map(cleanObject);
  if (typeof obj === 'object') {
    const out = {};
    for (const k of Object.keys(obj)) out[k] = cleanObject(obj[k]);
    return out;
  }
  return obj;
}
```

**Cuándo se aplica**:

1. En `/api/full-generate` antes de devolver el JSON al cliente.
2. En `/api/refine` antes de devolver el patch.
3. En `/api/generate` antes de devolver el JSON.

**Cuándo NO se aplica**:

1. En `/api/parse` (es parsing de un solo campo, los reemplazos pueden
   romper datos legítimos como un nombre de empresa "Robusto Foods").

### Reglas adicionales sobre guion largo

- Guion **medio** (–, U+2013) está permitido (lo usamos en algunas date
  ranges "2024–2026").
- Guion **largo** (—, U+2014) está prohibido. Reemplazo:
  - Entre espacios (" — "): `→` `": "` (dos puntos + espacio).
  - Sin espacios o pegado: `→` `","` (coma).

---

## 10 · ABSORPTION CLAUSE [VERBATIM]

### Contexto

Cláusula opcional que define las condiciones bajo las cuales el cliente
puede incorporar el perfil que provee Niuro a su payroll. Es un
mecanismo legal para proteger el negocio de Niuro — si el cliente quiere
"comprar" el talento, paga el 17% del valor anualizado del contrato.

**[REGLA DURA]** Esta cláusula:

- **NO** la genera el LLM. Está hardcoded en el frontend, no en el system prompt.
- **Sí** se activa explícitamente por el rep desde el modal turbo o el
  editor (`proposal.absorption.enabled = true`).
- **Default**: OFF en cada propuesta nueva.
- **Si el cliente la pidió en la reunión**, el LLM debería incluir un
  `dataPoint` neutro como "Cliente expresó interés en opción de
  incorporación directa (a definir)" — pero **no** escribe la cláusula
  ni menciona porcentajes ni cuotas. Es el rep quien activa el toggle.

### Texto canónico [VERBATIM]

Vive en `js/templates.js` como template literal dentro de `renderStaff()`.
Se renderiza al PDF solo si `proposal.absorption.enabled === true`.

```
Cláusula de incorporación directa al payroll del Cliente

En caso de que el Cliente desee incorporar directamente al perfil
provisto por Niuro a su plantilla (payroll), se requiere cumplir las
siguientes condiciones de manera previa e ineludible:

(a) Haber completado un mínimo de 6 meses de servicio activo bajo el
    presente acuerdo.

(b) Notificar a Niuro con al menos 30 días de anticipación por escrito.

(c) Pagar una compensación equivalente al 17% del valor anualizado del
    contrato vigente para ese perfil, calculado sobre la tarifa mensual
    al momento de la solicitud{VARIANTE_C}.

(d) La incorporación solo podrá formalizarse una vez que Niuro haya
    recibido y confirmado el pago{EXTRA_D}. No hay posibilidad de
    transición al payroll mientras la compensación esté pendiente.

Esta cláusula aplica sin límite de tiempo mientras el perfil sea
provisto por Niuro. No existe ningún período después del cual la
incorporación directa sea posible sin compensación.
```

### Variantes según `installments`

| `installments`            | `{VARIANTE_C}`                             | `{EXTRA_D}`                         |
| ------------------------- | ------------------------------------------ | ----------------------------------- |
| `1` (pago único, default) | `, en una sola exhibición`                 | (nada)                              |
| `3`                       | `, pagadero en 3 cuotas mensuales iguales` | ` completo de las cuotas acordadas` |
| `5`                       | `, pagadero en 5 cuotas mensuales iguales` | ` completo de las cuotas acordadas` |

### Ejemplo aplicado (renderizado en el PDF)

Si `pricing.monthlyMin` está definido:

- **Tarifa mensual referencial**: `{monthlyMin}` `{currency}`
- **Valor anualizado del contrato**: `{monthlyMin × 12}` `{currency}`
- **Compensación por incorporación directa**: `{monthlyMin × 12 × 0.17}`
  `{currency}` (redondeado a entero)
- **Forma de pago**:
  - Si `installments === 1`: "una sola exhibición, previa a la transición
    al payroll"
  - Si `installments === 3`: "3 cuotas mensuales iguales de
    `{comp / 3}` `{currency}`, comenzando previo a la transición"
  - Si `installments === 5`: "5 cuotas mensuales iguales de
    `{comp / 5}` `{currency}`, comenzando previo a la transición"

### JSX del bloque toggle en modal turbo [VERBATIM]

Vive en `js/builder.jsx` dentro del modal turbo, entre el textarea de
notas y el dropzone del logo. Usa CSS de `styles/platform.css`
(`.turbo-absorption*` classes — listadas en §16).

```jsx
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
          Solo actívala si el cliente pidió la opción de quedarse con el talento. Si no la pidió,
          dejarla fuera.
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
```

### Condición de render en el PDF [VERBATIM]

```javascript
${
  absorptionEnabled
    ? `
<div class="special-card">
  <div class="card-header">
    <div class="card-icon">${ICONS.fileSign}</div>
    <h3>Cláusula de incorporación directa al payroll del Cliente</h3>
  </div>
  <p>
    En caso de que el Cliente desee incorporar directamente al perfil
    provisto por Niuro a su plantilla (payroll), se requiere cumplir las
    siguientes condiciones de manera previa e ineludible:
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
```

Donde `absorptionExample` es:

```javascript
const annualized = monthlyMin * 12;
const comp = Math.round(annualized * 0.17);
const perInstallment = Math.round(comp / absorptionInstallments);
const paymentLine =
  absorptionInstallments === 1
    ? `<li>Forma de pago: <strong>una sola exhibición, previa a la transición al payroll</strong></li>`
    : `<li>Forma de pago: <strong>${absorptionInstallments} cuotas mensuales iguales de ${fmtAmount(perInstallment, currency)}</strong>, comenzando previo a la transición</li>`;
const absorptionExample = `
  <div style="margin-top: 10px">
    <div style="font-size: 10px; font-weight: 700; margin-bottom: 5px; color: #111827;">Ejemplo aplicado (base referencial ${fmtAmount(monthlyMin, currency)} / mes):</div>
    <ul>
      <li>Tarifa mensual referencial: ${fmtAmount(monthlyMin, currency)}</li>
      <li>Valor anualizado del contrato: ${fmtAmount(annualized, currency)}</li>
      <li>Compensación por incorporación directa: <strong>${fmtAmount(comp, currency)}</strong></li>
      ${paymentLine}
    </ul>
  </div>`;
```

---

## 11 · CHECKLIST [VERBATIM]

### `generateChecklist(p)` — items canónicos

Función en `js/templates.js`. Retorna un array de items con shape:

```typescript
type ChecklistItem = {
  kind: 'pending' | 'review' | 'ok';
  text: string; // HTML permitido (<strong>)
  refineInstruction?: string; // si presente, el botón "Resolver con IA"
  // dispara /api/refine con esta instrucción
};
```

### Items COMUNES (staff-aug y sprint)

```javascript
// Falta nombre del cliente
{ kind: 'pending', text: 'Falta el <strong>nombre del cliente</strong> — sin esto el título y badges quedan vacíos.',
  refineInstruction: 'El nombre del cliente falta. Si lo encontrás en el contexto, complétalo.' }

// Falta industria
{ kind: 'pending', text: 'Falta la <strong>industria</strong> — aparece en badges y contexto.',
  refineInstruction: 'La industria del cliente falta. Si podés inferirla del contexto, complétala en el contextParagraph y dataPoints.' }

// Falta país
{ kind: 'pending', text: 'Falta el <strong>país</strong> del cliente.',
  refineInstruction: 'El país del cliente falta. Si aparece en algún contexto, complétalo.' }

// Resumen ejecutivo sin generar
{ kind: 'pending', text: 'Resumen ejecutivo del blue-box <strong>sin generar</strong>.',
  refineInstruction: 'El resumen ejecutivo está vacío. Escribe uno de 110-150 palabras con los datos disponibles del cliente.' }

// Contexto vacío
{ kind: 'pending', text: 'Contexto del Cliente <strong>vacío</strong> — bloque clave de la página 1.',
  refineInstruction: 'El párrafo de contexto del cliente está vacío. Escribe uno de 40-55 palabras con los datos disponibles.' }

// dataPoints < 4
{ kind: 'review', text: 'Bullets de <strong>datos clave</strong>: revisa que cubran industria, stack, retos y stakeholders.',
  refineInstruction: 'Completa los bullets de datos clave para que cubran: industria, stack técnico, retos principales, urgencia y stakeholders.' }

// Voz Niuro
{ kind: 'review', text: 'Voz Niuro: NO aparecen <strong>palabras prohibidas</strong> (robusto, transformador, potenciar, fundamental, panorama, crucial, sinergias, leverage, empower, seamless, adicionalmente, outsourcing, guion largo —).',
  refineInstruction: 'Revisa toda la propuesta y reemplaza cualquier palabra prohibida (robusto, transformador, potenciar, fundamental, panorama, crucial, seamless, sinergias, leverage, empower, adicionalmente, outsourcing, reclutamiento, reclutador, guion largo) por alternativas en voz Niuro.' }

// Tono founder
{ kind: 'review', text: 'Tono: la propuesta debe sentirse <strong>founder a founder</strong>, no consultora corporativa.',
  refineInstruction: 'Ajusta el tono de la propuesta para que sea más directo, cercano y founder a founder. Elimina cualquier lenguaje corporativo.' }

// Cards ≤ 32 palabras
{ kind: 'review', text: 'Cards: máximo <strong>32 palabras y 2 frases</strong> por descripción — recorta si exceden.',
  refineInstruction: 'Recorta las cards que excedan 32 palabras o 2 frases. Mantén la información clave pero compacta.' }

// Coffee Test
{ kind: 'review', text: '<strong>Coffee Test</strong>: ¿lo mostrarías en una reunión con el CEO del cliente sin editar nada?' }

// PDF descargado
{ kind: 'review', text: 'PDF descargado y revisado (no solo el preview del browser). Pricing en primera página. Logos cliente izquierda / Niuro derecha.' }

// CSS print OK
{ kind: 'ok', text: 'CSS de impresión OK — `break-inside: avoid` aplicado en tablas, blue-box, pricing-box.' }

// Templates embebidos
{ kind: 'ok', text: 'Templates embebidos desde el design system — no dependes de adjuntos externos.' }
```

### Items ESPECÍFICOS de staff-aug (Carlos)

```javascript
// Falta rol/perfil
{ kind: 'pending', text: 'Falta el <strong>rol/perfil</strong> a contratar.',
  refineInstruction: 'El rol a contratar falta. Si hay información en el contexto o cards, infiere el rol y stack.' }

// Falta monthlyMin
{ kind: 'pending', text: 'Falta el <strong>presupuesto mensual</strong> (costo empresa).',
  refineInstruction: null }

// Solo min, no max (sugerir rango)
{ kind: 'review', text: 'Solo definiste el monto mínimo. ¿Quieres dar un <strong>rango</strong> (min–max) para ampliar pool de perfiles?',
  refineInstruction: null }

// Summary empieza con "Entendemos que..."
{ kind: 'review', text: 'Summary empieza con <strong>"Entendemos que [cliente]..."</strong>',
  refineInstruction: 'Reescribe el summary para que empiece con "Entendemos que [cliente]..." y mencione el filtro <4% de Niuro en las primeras 2 frases.' }

// Filtro <4%
{ kind: 'review', text: 'Filtro de Niuro (<strong>&lt; 4% pasan</strong>) aparece en los primeros 2 bloques.',
  refineInstruction: 'Agrega en el summary o en una de las primeras cards la frase "menos del 4% de los perfiles pasan el proceso de validación de Niuro".' }

// NO 30/60/90 días
{ kind: 'review', text: 'NO hay menciones de <strong>"30/60/90 días"</strong> como marco de valor en cards ni roadmap.',
  refineInstruction: 'Reemplaza cualquier mención de 30/60/90 días en titles, focus o activities. Usa "Arranque", "Primeras entregas", "Integración plena", "Autonomía" como tramos.' }

// NO outsourcing/reclutamiento/staff-aug como opening
{ kind: 'review', text: 'NO aparecen <strong>"outsourcing"</strong>, <strong>"reclutamiento"</strong> ni <strong>"staff augmentation"</strong> como opening del summary.',
  refineInstruction: 'Quita "outsourcing", "reclutamiento", "reclutador" y elimina "staff augmentation" si aparece como concepto de apertura. Sustituye por "plataforma de ingeniería de alta exigencia" o "perfil validado".' }

// Cláusula de absorción canónica
{ kind: 'review', text: '<strong>Cláusula de absorción</strong>: si aplica, texto canónico completo (6 meses · 30 días aviso · 17% pago único · pago antes de transición). Si NO aplica, no debe estar en la propuesta.' }

// Presencialidad / modalidad
{ kind: 'review', text: 'Presencialidad / modalidad: explícitamente especificada (full-time dedicado, remoto desde LATAM, etc.).' }
```

### Items ESPECÍFICOS de sprint

```javascript
// Falta precio total
{ kind: 'pending', text: 'Falta el <strong>precio total</strong> del sprint.',
  refineInstruction: null }

// Falta startDate
{ kind: 'pending', text: 'Falta la <strong>fecha de inicio</strong> oficial del sprint.',
  refineInstruction: null }

// Hitos sin fechas/montos
{ kind: 'pending', text: '<strong>Hitos de pago</strong> sin fechas o montos confirmados.',
  refineInstruction: null }

// < 3 milestones
{ kind: 'review', text: 'Solo hay X hito(s) de pago. El estándar es 4 (20% setup + 3 cuotas).' }

// Falta duration
{ kind: 'pending', text: 'Falta la <strong>duración</strong> del sprint (en meses).',
  refineInstruction: 'La duración del sprint falta. Si hay referencia en el contexto, complétala en los campos de roadmap.' }

// NDA coordinado
{ kind: 'review', text: 'Confirma que el NDA con representante legal del cliente está coordinado <strong>antes del inicio</strong>.' }

// Razón social / RUT
{ kind: 'review', text: 'Razón social, RUT y representante legal del cliente: revisa que sean los oficiales.' }
```

### Render del checklist en el builder

- Sidebar derecho (`.checklist-drawer`, 380px ancho), toggleable con botón
  "Checklist" del topbar.
- Cada item con icono según `kind`:
  - `pending` → ○ (círculo vacío, naranja)
  - `review` → ◐ (medio lleno, amber)
  - `ok` → ● (lleno, green)
- Botón "Resolver con IA" en items con `refineInstruction` — dispara
  `/api/refine` con `{ proposal, instruction: item.refineInstruction }`.

---

## 12 · UI FLOWS

Descripción de cada vista. **Layout, componentes, interacciones**.
La paleta y la tipografía exactas viven en §16.

### 12.1 · Sidebar (256 px ancho, fijo)

```
┌──────────────────────────────┐
│  ◉  Cotizador Niuro          │  brand mark (Fraunces 18px navy)
│                              │
│  [+ Nueva propuesta]   N     │  CTA primary gold + shortcut hint
│  [⌘K] Buscar propuestas      │  command palette trigger
│                              │
│  WORKSPACE                   │  section label (mono 10px caps)
│  ▸ Propuestas      ● 12      │  active state: gold left-bar
│  ▸ Analíticas                │  count badge mono
│  ▸ Equipo                    │
│  ▸ Ajustes                   │
│                              │
│  FILTROS                     │
│  ▸ Staff Aug       6         │  filter shortcuts (click → setea route)
│  ▸ Sprint          6         │
│                              │
│  ────────────────────────    │
│  ● KV ok · Groq ok          │  health status (verde si /api/health 200)
│  ────────────────────────    │
│  👤 Tomás                    │  user footer (avatar + nombre)
│  📧 tomas@niuro.io           │  email si disponible (LocalStorage)
└──────────────────────────────┘
```

- Brand mark click → `/dashboard`
- Active state: `background: rgba(255,209,102,0.12)` + `border-left: 3px solid gold`
- Hover state: `background: rgba(255,255,255,0.04)`

### 12.2 · Dashboard

Layout vertical:

1. **Hero** (`.dash-hero`):
   - Greeting Fraunces 44px: "Oye <strong>Tomás</strong>, hay <em>6 propuestas en juego</em>"
   - Lead Inter 15px: párrafo corto sobre el workspace.
   - Botones derecha: `Configurar` (ghost) + `+ Nueva propuesta` (primary gold).
2. **Stats strip** (`.dash-stats`, 4 cards en grid):
   - Pipeline activo USD
   - Conversion rate (%)
   - MRR activo (USD)
   - Avg ticket (USD)
   - Win rate (%)
   - Esta semana (count)
   - Cada card tiene: `.stat-label` (mono caps 10px) + `.stat-value`
     (Fraunces 36px navy) + `.stat-foot` (Inter 12px) + sparkline opcional.
   - Gold tab `::before` arriba-izquierda.
3. **Toolbar** (`.filters`):
   - Search input (`.search`, magnifier icon + placeholder "Buscar por cliente, industria, perfil…").
   - Chip group modo: Todas / Staff Aug / Sprint.
   - Divider vertical.
   - Chip group estado: Todos / Borrador / Enviada / Firmada.
   - Spacer + counter mono "X de Y propuestas".
4. **Tabla de propuestas** (`.prop-table`):
   - Grid `1fr 110px 130px 140px 110px 36px`
   - Header `.prop-row.header` con mono caps + parchment bg
   - Rows con hover parchment + cursor pointer.
   - Cols: Cliente (logo + nombre + meta) / Modo (pill) / Estado (dot + label) / Valor (right-aligned con `<small>`) / Actualizada (mono) / Action (⋯).
5. **Activity feed drawer** (lateral derecho, toggleable):
   - Lista de audit events últimas 24h.
   - Cada event con icono + descripción + timestamp relativo + link a propuesta.

### 12.3 · Mode Selector (modal)

Modal centrado, backdrop `rgba(5,15,65,0.55)` con `backdrop-filter: blur(8px)`.
Border-radius 20px, max-w 920px. Gold top-bar 6px `::before`.

Eyebrow mono "// nueva propuesta" + h2 Fraunces 44px "¿Qué tipo de propuesta armamos?" + sub Inter 16px.

Dos cards:

**Staff Augmentation card** (cobalt accent):

- Icono `Ico.UserPlus` (44×44 cobalt-subtle bg)
- h3 "Staff Augmentation"
- Tag mono "perfil · por mes · renovable"
- Párrafo: "El cliente suma uno o más ingenieros a su equipo. Cobramos
  mensual, en la moneda del cliente. Cláusula de absorción opcional."
- Lista (bullets con gold dash 8×1.5px):
  - "Inversión mensual + IVA"
  - "Shortlist en 6–10 días"
  - "Cláusula opcional · 17% del valor anualizado"
  - "Tramos: Arranque / Primeras entregas / Integración / Autonomía"
- Arrow link cobalt: "empezar staff aug →"

**Project Sprint card** (gold accent):

- Icono `Ico.Bolt` (gold-subtle bg)
- h3 "Project Sprint"
- Tag mono "consultoría · precio cerrado · fechas"
- Párrafo: "El cliente paga por un resultado entregado, no por horas ni
  perfiles. Precio total + hitos de pago. NDA obligatorio."
- Lista:
  - "Inversión total · precio cerrado"
  - "Hitos de pago con fechas exactas"
  - "Equipo dedicado al sprint"
  - "Continuidad opcional a Staff Aug"
- Arrow link "empezar sprint →"

### 12.4 · Builder

Layout en 3 columnas:

```
┌──────────────────────────────────────────────────────────────────┐
│ ← Propuestas  /  LocalShop  /  Staff Aug   ●Borrador  Guardando…│  topbar
│                              [Checklist] [⋯] [↓PDF] [⎇ Compartir]│
├──────────────────────────────────────────────────────────────────┤
│         │                                  │                     │
│  CHAT   │      PREVIEW IFRAME              │   CHECKLIST DRAWER  │
│  480px  │      flex-1                      │      380px          │
│         │                                  │      (opcional)     │
│         │                                  │                     │
│  bot:   │     ┌────────────────────┐       │   ○ Falta cliente   │
│  ¿Para  │     │                    │       │   ◐ Reescribe ...   │
│  qué    │     │   Propuesta v4     │       │   ● CSS print OK    │
│ cliente?│     │   (preview live)   │       │                     │
│         │     │                    │       │                     │
│  user:  │     └────────────────────┘       │                     │
│ LocalShp│                                  │                     │
│         │                                  │                     │
│ [chips: │                                  │                     │
│  Turbo, │                                  │                     │
│  Skip]  │                                  │                     │
│         │                                  │                     │
│ ▼ input │                                  │                     │
└──────────────────────────────────────────────────────────────────┘
```

#### Topbar del builder

- Back link: `← Propuestas`
- Breadcrumb: nombre del cliente / Modo (pill)
- Status badge clickeable (popover con todos los status)
- Save indicator: "Guardando…" con spinner, "Guardado" con check verde, "Error al guardar" en rojo.
- Acciones (derecha): `Checklist` (toggle drawer), `⋯` (menú: Duplicar, Regenerar, Borrar), `↓ PDF`, `⎇ Compartir`.

#### Chat pane (`.chat-pane`, 480px)

- Header: "Conversación", botón "Turbo" prominente (abre modal turbo).
- Lista de mensajes (auto-scroll al fondo):
  - **bot**: gris claro, navy text, avatar Niuro circular cobalt.
  - **user**: warm-white, navy text, avatar gold con inicial de Tomás.
- Step progress: serie de dots arriba del input mostrando step actual de los 10 steps (client_name, industry, country, role, duration, start_date, pricing_staff/sprint, notes, transcript).
- Quick reply chips: contextuales al step actual (ej. en country: "Chile", "México", "Argentina").
- Smart refinement chips después de generar: "Acortar summary", "Más técnico", "Más conservador".
- Input area:
  - Textarea auto-resize (max 6 líneas).
  - Botón send (cobalt). Disabled si vacío.
  - Shortcut: ⌘+Enter para enviar.

#### Preview pane (`.preview-pane`, flex-1)

- Iframe `srcDoc` con `renderDocument(proposal, proposalCss)`.
- Auto-refresh en cada cambio del estado proposal.
- Zoom slider abajo (50–100%).
- Botón "Página entera" → fitScript zoom adaptativo.

#### Modal turbo (`.turbo-modal`)

Overlay backdrop blur 8px, modal centrado max-w 720px.

Eyebrow mono "// modo turbo" + h2 Fraunces "Pega la conversación y nosotros armamos".

5 campos en orden:

1. **Transcripción de la reunión** (`.turbo-textarea`):
   - Textarea grande (rows 10, max-rows 20).
   - Placeholder: "Pega aquí la transcripción de Granola, Fireflies, Otter…"
   - Validación: min 80 chars, sino mostrar hint "Necesitamos al menos 80 caracteres para inferir contexto".
2. **Notas, conclusiones o PRD** (opcional, `.turbo-textarea.notes`):
   - Textarea más chico (rows 4).
   - Placeholder: "Resumen de la reunión, descripción de cargo, contexto adicional."
3. **Cláusula de incorporación directa al payroll** (opcional):
   - Markup en §10.
4. **Logo del cliente** (opcional, dropzone):
   - Dropzone con border-dashed.
   - Acepta png/jpeg/svg/webp.
   - Si no se sube, el endpoint `/api/client-logo` busca uno automático tras la generación.
5. **Botones**:
   - `Cancelar` (ghost, cierra modal)
   - `Generar propuesta` (primary gold, disabled si transcript < 80 chars).
   - Shortcut: ⌘+Enter para submit.

Loading state: spinner cobalt + texto "Armando tu propuesta… (10–30s)".

### 12.5 · Analytics

Layout:

1. **KPI strip**: 4 stats (Pipeline activo USD / Win rate / MRR activo / Avg ticket).
2. **Period selector**: pills "Este mes / Este trimestre / Este año / Todo".
3. **Revenue chart**: SVG viewBox 480×150. Barras por mes de los últimos 6, color cobalt. Hover muestra tooltip mono.
4. **Funnel**: 4 stages horizontales (Draft → Sent → In review → Signed). Width proporcional al count. Conversion rate entre cada par.
5. **Mode split**: donut chart Staff Aug vs Sprint con totales en USD.
6. **Author table**: leaderboard con cols `Owner · Propuestas · Firmadas · Win rate · MRR generado · Última propuesta`.

### 12.6 · Equipo (Team v3)

Layout: leaderboard con cards horizontales (full-width).

Cada card:

- Avatar (40×40) + nombre (Inter semi 16px) + email (mono 11px).
- 4 stats inline: Pipeline activo, Firmadas, Win rate, Última actividad.
- Click expande inline mostrando últimas 5 propuestas del rep.

Sort tabs arriba: "Pipeline / Firmadas / Win rate / Actividad".

### 12.7 · Settings

Tabs verticales (sidebar izquierdo, 200px):

- **Plantillas** (templates de propuestas, [TODO post-recreación])
- **Voz y tono** (editor de `settings:voice` en KV)
- **Razones sociales** (CRUD de razones sociales del cliente)
- **Tipo de cambio** (FX overrides para `settings:fx_overrides`)
- **IA y backend** (debug info: health endpoint, modelos en uso, rate limits)

Tab "Voz y tono":

- Textarea para `voiceLine`
- Textarea para `banned` (csv)
- Textarea para `rules` (newline-separated)
- Preview del system prompt resultante (lo que `getVoiceRules()` retornaría).
- Botón "Guardar" → PUT `/api/settings` con `{ key: 'voice', value: {...} }`.

### 12.8 · Command Palette (⌘K)

Modal centrado, max-w 600px, backdrop blur.

- Input principal con icono search izquierda.
- Lista resultados:
  - "Comandos" (acciones rápidas: Nueva propuesta, Ir a dashboard, etc.)
  - "Propuestas" (matches en client name, industry).
- Keyboard nav: ↑/↓ para mover, Enter para ejecutar, Esc cierra.

### 12.9 · NamePrompt

Modal centrado mini (max-w 400px), aparece al boot si LocalStorage
`niuro_user_name` está vacío.

- Eyebrow: "// bienvenida"
- h3: "¿Cómo te llamas?"
- Sub: "Tu nombre va a aparecer como autor de las propuestas que crees."
- Input single line.
- Botón "Continuar" (primary, disabled si vacío).

---

## 13 · API ENDPOINTS (10 endpoints)

Patrón común para todos los handlers:

```javascript
import { kv } from '@vercel/kv';
import { jsonResponse, errorResponse, readBody } from './_lib/llm.js';
import { checkLimit, tooManyRequests } from './_lib/ratelimit.js';
import { logEvent } from './_lib/audit.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return errorResponse(res, 405, 'Method not allowed');
  try {
    const limit = await checkLimit(req, 'ai' /* o 'crud' */);
    if (!limit.success) return tooManyRequests(res, limit);

    const body = await readBody(req);
    // ... lógica ...
    return jsonResponse(res, 200, result);
  } catch (e) {
    console.error('endpoint error:', e);
    return errorResponse(res, 500, e.message || 'Error', String(e));
  }
}
```

### 13.1 · `GET /api/health`

Verifica que KV y Groq estén operativos.

**Response**:

```json
{
  "ok": true,
  "checks": {
    "kv": true,
    "kvLatencyMs": 42,
    "groq": true,
    "models": {
      "deep": "llama-3.3-70b-versatile",
      "fast": "llama-3.1-8b-instant"
    },
    "timestamp": "2026-05-20T12:00:00.000Z"
  }
}
```

KV check: `await kv.ping()` con timeout 1000ms. Groq check: HEAD a
`https://api.groq.com/openai/v1/models` con auth header, timeout 2000ms.

### 13.2 · `GET /api/proposals`

Lista todas las propuestas, sorted by `updatedAt` desc.

**Response**: `{ proposals: Proposal[] }`

Implementación: `listProposals()` de `kv.js` con `zrange(proposals:idx, 0, -1, { rev: true })` + `mget(proposalKey(id))`.

### 13.3 · `POST /api/proposals`

Crea o upserts una propuesta.

**Request**: `{ proposal: Proposal }`

**Response**: `{ proposal: ProposalWithIdAndTimestamps }`

Implementación: `saveProposal(proposal)` de `kv.js`. Si `proposal.id` es
null, genera nuevo `p-{uuid}`.

### 13.4 · `GET/PUT/DELETE /api/proposals/[id]`

Dinámico por ID.

- GET → `getProposal(id)`, 404 si no existe.
- PUT → `saveProposal({ ...existing, ...body, id })`. Mantiene `createdAt`.
- DELETE → `deleteProposal(id)`. Borra de KV y del sorted set.

### 13.5 · `GET/PUT /api/settings?key=K`

GET: `getSetting(key, null)`. Retorna `{ key, value }` o `{ key, value: null }`.

PUT: `saveSettingTracked(key, body.value)`. Si `key === 'voice'`, invalida
el cache de `getVoiceRules` para que la siguiente call lo lea fresco.

### 13.6 · `GET/POST/DELETE /api/snapshots?id=X`

Versiones históricas de una propuesta, max 10 por propuesta.

- GET `?id=X` → `{ snapshots: [{ ts, name, proposal }, ...] }` (last 10).
- POST `?id=X` body `{ proposal, name? }` → guarda snapshot. Si excede 10, borra la más vieja.
- DELETE `?id=X&ts=T` → borra snapshot específico.

Keys KV:

- `snapshot:{proposalId}:{ts}` — JSON completo.
- `snapshot_idx:{proposalId}` — array de `{key, name, ts}`.

### 13.7 · `POST /api/parse`

Parsea input del usuario en el chat del builder para un step específico.

**Request**:

```json
{
  "step": "client_name" | "industry" | "country" | "role" | "duration" | "start_date" | "pricing_staff" | "pricing_sprint" | "notes" | "transcript",
  "input": "El cliente es Finu",
  "context": { "transcript": "...", "client": {...}, ... }
}
```

**Response**: depende del step. Ej. para `client_name`:

```json
{ "valid": true, "value": "Finu" }
```

o

```json
{ "valid": false, "askAgain": "No pude extraer el nombre. ¿Podés repetirlo?" }
```

Modelo: MODEL_FAST por default. Si el input matchea `TRANSCRIPT_REF_RE`
(ej. "está en la transcripción", "ya lo dije", "míralo"), escala a
MODEL_DEEP y incluye la transcripción completa en el system prompt.

Bucket de rate limit: `ai`.

### 13.8 · `POST /api/scrape`

Scrape de URL de vacante para extraer rol/stack.

**Request**: `{ url: "https://www.linkedin.com/jobs/view/..." }`

**Response**:

```json
{
  "ok": true,
  "role": "Senior Full Stack Developer",
  "stack": ["React", "Node", "Postgres"],
  "modality": "Híbrido",
  "location": "Santiago, Chile",
  "seniority": "Senior",
  "company": "LocalShop",
  "industry": "Retail tech",
  "summary": "Senior FS para core de data en retail."
}
```

Implementación: `fetch(url)` con UA propio → strip HTML → cap 8000 chars
→ MODEL_FAST con prompt de extracción.

Bucket: `ai`.

### 13.9 · `POST /api/client-logo`

Busca el logo del cliente automáticamente.

**Request**: `{ name, website? }`

**Response**: `{ ok: true, logoSrc: "https://logo.clearbit.com/..." }` o
fallback a `{ ok: false, initial: "L", logoColor: "#3B5FE5" }`.

Estrategia:

1. Si viene `website`, probar `https://logo.clearbit.com/{domain}`.
2. Si Clearbit 404, probar `https://www.google.com/s2/favicons?domain={domain}&sz=128`.
3. Si nada, fallback al avatar de inicial + color hash.

Bucket: `ai`.

### 13.10 · `POST /api/generate`

Genera contenido editorial dado el shape de proposal (sin transcript).

**Request**: `{ proposal: Proposal }`

**Response**: `Partial<Proposal>` con `summary`, `contextParagraph`,
`dataPoints`, `objectiveCards`, `scopeCards`, `governanceCards`,
`roadmap`, `team`, `risks`.

Diferencia con `/api/full-generate`: este endpoint asume que ya hay
cliente, rol, etc. en el proposal — solo regenera el contenido editorial.

Modelo: MODEL_DEEP.

Post-processing: `cleanObject(result)` (§9).

Bucket: `ai`.

### 13.11 · `POST /api/full-generate`

El endpoint estrella. Recibe transcript + notes + mode, devuelve
propuesta completa.

**Request**:

```json
{
  "transcript": "Reunión con LocalShop. Marco y Larissa están buscando un Senior Full Stack...",
  "notes": "Stack: Django, Flutter. Pago mensual ~$4.2M CLP.",
  "mode": "staff-aug"
}
```

**Response**: Proposal completa con todas las cards.

Flow:

1. Validar `transcript.length >= 80`.
2. `compressIfNeeded(transcript, notes)` — si suma > ~12k chars,
   pre-comprime con MODEL_FAST.
3. `getVoiceRules()` para inyectar voz dinámica.
4. Construir system prompt: voz + STAFF_AUG_RULES (si staff-aug) + FEW_SHOT + reglas comunes + shape JSON esperado.
5. `callWithRetry(MODEL_DEEP, system, user)` — 3 retries con backoff 8s/16s/32s en 429.
6. `cleanObject(result)` para sanitizar voz.
7. Setear `client.initial` si vacío, `client.logoColor` con paleta de
   colors random.
8. (sprint) Calcular milestones: 20% setup + 3 cuotas mensuales del
   80% restante.
9. `logEvent({ action: 'generate', entity: 'proposal', ... })`.
10. Retornar JSON.

Bucket: `ai`.

### 13.12 · `POST /api/refine`

Patch pattern. Recibe propuesta completa + instrucción, retorna **solo**
los campos que cambiaron.

**Request**:

```json
{
  "proposal": { ... shape completo ... },
  "instruction": "Acorta el summary a 100 palabras"
}
```

**Response**: `{ patch: { summary: "...", contextParagraph: "..." } }`
con solo los campos modificados. El cliente hace merge:
`{ ...proposal, ...patch }`.

Modelo: MODEL_DEEP.

System prompt: voz + REFINE_RULES (instrucción al modelo de devolver
**solo** los campos cambiados, no la propuesta entera).

Post-processing: `cleanObject(patch)` + `trimWords` por campo (summary
max 170, contextParagraph max 60, card.body max 32).

Bucket: `ai`.

---

## 14 · PDF GENERATION

Mecanismo exacto en `builder.jsx` → `handleDownloadPDF()`:

```javascript
async function handleDownloadPDF() {
  const proposal = currentProposal;
  // 1. Renderizar HTML completo
  const html = window.NiuroTemplates.renderDocumentStandalone(proposal, window.NIURO_PROPOSAL_CSS);

  // 2. Inyectar título + meta filename + fitScript en <head>
  const filename = `propuesta-${proposal.mode}-${slugify(proposal.client.name)}.pdf`;
  const titleAndMeta = `
    <title>${esc(proposal.client.name)} · Niuro</title>
    <meta name="filename" content="${filename}" />
  `;
  const fitScript = `
    <script>
      const MAX_USABLE_PX = 1010; // Altura usable de página A4 a 96dpi con márgenes 1cm
      function fitPages() {
        document.querySelectorAll('.page').forEach((page) => {
          page.style.zoom = ''; // reset
          const h = page.scrollHeight;
          if (h > MAX_USABLE_PX) {
            const zoom = Math.max(0.5, MAX_USABLE_PX / h);
            page.style.zoom = String(zoom);
          }
        });
      }
      window.addEventListener('load', async () => {
        await document.fonts.ready;
        fitPages();
        setTimeout(fitPages, 100);
        setTimeout(() => window.print(), 200);
      });
      window.addEventListener('afterprint', () => window.close());
    </script>
  `;
  const finalHtml = html.replace('</head>', titleAndMeta + fitScript + '</head>');

  // 3. Abrir en nueva pestaña
  const w = window.open('', '_blank');
  if (!w) {
    alert('Activa los popups para descargar el PDF.');
    return;
  }
  w.document.write(finalHtml);
  w.document.close();
}
```

### `renderDocumentStandalone(proposal, css)`

Vive en `js/templates.js`. Retorna un HTML completo (`<!doctype html>...

</html>`) con:

- `<head>` con `<meta charset>`, `<title>` placeholder, `<style>` con
  `css` inline (el CSS de `proposal-css.js`).
- `<body>` con `renderDocument(proposal)`.

### `renderDocument(proposal)`

Switch entre `renderStaff(proposal)` y `renderSprint(proposal)` según
`proposal.mode`.

Estructura del PDF (5 páginas A4):

**Página 1**:

- Header: logo cliente (izquierda) + logo Niuro (derecha).
- doc-title: eyebrow ("Propuesta comercial · Staff Augmentation · {date}")
  - h1 ("{rol} para {cliente}") + sub ("industria · país").
- Blue box:
  - Summary (HTML con `<strong>`).
  - Context box embebido (paragraph + bullets).
  - Badges (6 chips con icono + texto).
  - Highlight text (pricing one-liner).

**Página 2**: 4 cards "Por qué Niuro" (staff-aug) o "Objetivo" (sprint).

**Página 3**: 6 cards "Alcance del perfil" o "Entregables" + 4 cards "Cómo trabajamos".

**Página 4**: Roadmap (4 tramos en grid 2×2) + Team (tabla con role, stack, modality, responsibilities).

**Página 5**:

- Pricing box hero.
- Risks (4 cards).
- (opcional) Cláusula de absorción si `proposal.absorption.enabled === true` (§10).
- Disclaimer.
- Footer con contacto + página.

### Filename PDF

`propuesta-{mode}-{client-slug}.pdf`

Ej: `propuesta-staff-aug-localshop.pdf`, `propuesta-sprint-finu.pdf`.

---

## 15 · KV STORAGE

Keys canónicas (Vercel KV = Upstash Redis):

| Key                          | Tipo        | Contenido                                                         |
| ---------------------------- | ----------- | ----------------------------------------------------------------- |
| `proposal:{id}`              | JSON string | Propuesta completa (shape §5)                                     |
| `proposals:idx`              | sorted set  | All proposal IDs, `score = updatedAt epoch ms`                    |
| `settings:{key}`             | JSON string | Generic key-value namespace (voice, entities, fx_overrides, etc.) |
| `settings:idx`               | sorted set  | All settings keys, `score = epoch ms`                             |
| `snapshot:{proposalId}:{ts}` | JSON string | Snapshot completo de propuesta en `ts`                            |
| `snapshot_idx:{proposalId}`  | JSON array  | `[{key, name, ts}, ...]`, max 10 entries                          |
| `audit:global`               | sorted set  | Audit events globales, `score = epoch ms`                         |

### Atomicidad

`saveProposal` hace 2 ops independientes en paralelo:

```javascript
await Promise.all([
  _kv.set(proposalKey(id), enriched),
  _kv.zadd(PROPOSALS_IDX, { score: Date.now(), member: id }),
]);
```

Si `id` ya existe en el sorted set, `zadd` actualiza el score (re-ordena
al tope). Esto reemplaza el array legacy con Read-Modify-Write que tenía
race condition (P0-2).

### Fallback in-memory

Si no hay env vars `KV_REST_API_URL` + `KV_REST_API_TOKEN`, se usa un
`Map` global. Sobrevive solo durante el cold-start. Solo para preview
deploys o dev local sin `vercel dev`.

### Migración lazy del legacy

Si existe `proposals:index` (array string) y `proposals:idx` está vacío,
se ejecuta migración lazy en la primera llamada a `listProposals` o
`saveProposal`. Score = `(Date.now() - posición_en_array)` para preservar
orden.

### ID format

```javascript
import { randomUUID } from 'node:crypto';
export function newId() {
  return 'p-' + randomUUID();
}
```

UUID v4 criptográficamente seguro (reemplaza `Math.random` que tenía
~3% colisión P0-8).

---

## 16 · PALETA + TIPOGRAFÍA [VERBATIM]

### `tokens/niuro-tokens.css` (esqueleto canónico)

```css
:root {
  /* ─── CORE PALETTE ─── */
  --niuro-navy: #050f41;
  --niuro-gold: #ffd166;
  --niuro-blue: #6694ff;

  /* ─── WARM BACKGROUNDS (never pure white) ─── */
  --niuro-warm-white: #faf9f5;
  --niuro-parchment: #f5f0e8;
  --niuro-cream: #fffdf5;
  --niuro-white: #ffffff; /* high-contrast contexts only */

  /* ─── ACCENT COLORS ─── */
  --niuro-cobalt: #3b5fe5;
  --niuro-amber: #d4940a;
  --niuro-steel: #94a3b8;
  --niuro-slate: #64748b;

  /* ─── EXTENDED NEUTRALS ─── */
  --niuro-warm-gray: #b0aea5;
  --niuro-light-warm-gray: #e8e6dc;
  --niuro-rich-black: #141413;
  --niuro-gray: #6b7280;

  /* ─── SEMANTIC STATUS ─── */
  --niuro-green: #16a34a;
  --niuro-red: #dc2626;

  /* ─── ALPHA / FUNCTIONAL ─── */
  --niuro-gold-highlight: rgba(255, 209, 102, 0.35);
  --niuro-gold-subtle: rgba(255, 209, 102, 0.15);
  --niuro-cobalt-subtle: rgba(59, 95, 229, 0.12);
  --niuro-amber-subtle: rgba(212, 148, 10, 0.12);
  --niuro-navy-10: rgba(5, 15, 65, 0.1);
  --niuro-navy-06: rgba(5, 15, 65, 0.06);

  /* ─── TYPOGRAPHY ─── */
  --font-display: 'Fraunces', Georgia, 'Times New Roman', serif;
  --font-heading: 'Host Grotesk', system-ui, -apple-system, sans-serif;
  --font-body: 'Inter', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', 'SF Mono', Menlo, monospace;

  --text-display-xl: 72px;
  --text-display: 56px;
  --text-h1: 64px;
  --text-h2: 44px;
  --text-h3: 30px;
  --text-body-lg: 22px;
  --text-body: 16px;
  --text-body-sm: 14px;
  --text-label: 13px;
  --text-caption: 11px;

  --fw-light: 300;
  --fw-regular: 400;
  --fw-medium: 500;
  --fw-semi: 600;
  --fw-bold: 700;

  --fraunces-weight: 700;
  --fraunces-opsz: 48;
  --fraunces-soft: 50;
  --fraunces-wonk: 1;

  --leading-tight: 1.1;
  --leading-snug: 1.2;
  --leading-normal: 1.5;
  --leading-relaxed: 1.65;
  --tracking-tight: -0.02em;
  --tracking-snug: -0.01em;
  --tracking-wide: 0.04em;
  --tracking-caps: 0.08em;

  /* ─── SPACING ─── */
  --space-2xs: 4px;
  --space-xs: 8px;
  --space-sm: 16px;
  --space-md: 24px;
  --space-lg: 40px;
  --space-xl: 60px;
  --space-xxl: 80px;

  /* ─── RADII ─── */
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 24px;
  --radius-card: 16px;
  --radius-button: 32px;
  --radius-pill: 9999px;

  /* ─── SHADOWS ─── */
  --shadow-sm: 0 2px 8px rgba(0, 0, 0, 0.04);
  --shadow-md: 0 4px 16px rgba(0, 0, 0, 0.06);
  --shadow-lg: 0 8px 32px rgba(0, 0, 0, 0.08);
  --shadow-gold-glow: 0 0 0 4px rgba(255, 209, 102, 0.35);

  /* ─── MOTION ─── */
  --ease-default: cubic-bezier(0.25, 0.1, 0.25, 1);
  --ease-spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --dur-fast: 150ms;
  --dur-base: 300ms;
  --dur-slow: 500ms;

  --gold-bar-height: 10px;
  --container-max: 1200px;
}

/* Base */
html,
body {
  margin: 0;
  padding: 0;
  background: var(--niuro-warm-white);
  color: var(--niuro-navy);
  font-family: var(--font-body);
  font-size: var(--text-body);
  line-height: var(--leading-relaxed);
  -webkit-font-smoothing: antialiased;
}

/* Semantic type */
.display {
  font-family: var(--font-display);
  font-size: 56px;
  font-weight: 600;
  font-variation-settings:
    'opsz' 48,
    'SOFT' 50,
    'WONK' 1;
  line-height: 1.1;
  letter-spacing: -0.02em;
}
h1 {
  font-family: var(--font-heading);
  font-size: 64px;
  font-weight: 700;
  line-height: 1.05;
  letter-spacing: -1px;
}
h2 {
  font-family: var(--font-heading);
  font-size: 44px;
  font-weight: 700;
}
h3 {
  font-family: var(--font-heading);
  font-size: 30px;
  font-weight: 600;
}
.eyebrow {
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  color: var(--niuro-slate);
  text-transform: lowercase;
}
.eyebrow::before {
  content: '// ';
}

/* Signature patterns */
.gold-underline {
  background: linear-gradient(
    to top,
    var(--niuro-gold-highlight) 0%,
    var(--niuro-gold-highlight) 30%,
    transparent 30%
  );
  display: inline;
  padding: 0 4px;
}
.gold-top-bar {
  position: relative;
}
.gold-top-bar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: var(--gold-bar-height);
  background: var(--niuro-gold);
  z-index: 2;
}
```

### Reglas hard del design system

- **NUNCA** uses `#FFFFFF` como fondo de página. Usar `--niuro-warm-white`
  (#FAF9F5). `--niuro-white` solo en contextos high-contrast (cards
  sobre fondo navy, modals sobre backdrop dark).
- **Fraunces** solo para hero numbers (`.stat-value`), h1 print del PDF,
  display de modals (`.mode-modal h2`).
- **Host Grotesk** para h1/h2/h3 del SaaS chrome y h2/h3 del PDF.
- **Inter** para body, UI, sub-labels.
- **JetBrains Mono** para eyebrows (`// label`), fechas, badges, código,
  status pills.
- **Gold top bar** (`gold-top-bar`) en modals importantes y en el sidebar
  del SaaS (`.sidebar::before { height: 4px; background: gold; }`).

### CSS de `.turbo-absorption` [VERBATIM]

Vive en `styles/platform.css`. **Copia literal** — el toggle + 3 pills es
el unicornio visual del modal turbo.

```css
.turbo-absorption {
  background: var(--niuro-parchment);
  border: 1px solid var(--niuro-light-warm-gray);
  border-radius: 12px;
  padding: 14px 16px;
}
.turbo-absorption-toggle {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  cursor: pointer;
  user-select: none;
}
.turbo-absorption-toggle input[type='checkbox'] {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  margin-top: 2px;
  cursor: pointer;
  accent-color: var(--niuro-cobalt);
}
.turbo-absorption-label {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 13px;
  color: var(--niuro-navy);
}
.turbo-absorption-label strong {
  font-weight: 700;
}
.turbo-absorption-sub {
  font-size: 11.5px;
  color: var(--niuro-warm-gray);
  line-height: 1.5;
}
.turbo-absorption-options {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px dashed var(--niuro-light-warm-gray);
}
.turbo-absorption-options-label {
  font-size: 11px;
  font-weight: 600;
  color: var(--niuro-warm-gray);
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 8px;
}
.turbo-absorption-segmented {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.turbo-absorption-pill {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  background: var(--niuro-white);
  border: 1px solid var(--niuro-light-warm-gray);
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
  transition:
    border-color 0.15s,
    background 0.15s,
    box-shadow 0.15s;
}
.turbo-absorption-pill:hover {
  border-color: var(--niuro-cobalt);
}
.turbo-absorption-pill.active {
  border-color: var(--niuro-cobalt);
  background: rgba(59, 95, 229, 0.06);
  box-shadow: 0 0 0 1px var(--niuro-cobalt) inset;
}
.turbo-absorption-pill:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.turbo-absorption-pill-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--niuro-navy);
}
.turbo-absorption-pill-hint {
  font-size: 10.5px;
  color: var(--niuro-warm-gray);
}
```

### CSS canónico del PDF (`proposal-css.js`)

El archivo `js/proposal-css.js` (~766 líneas) define `window.NIURO_PROPOSAL_CSS`
como string. Es el CSS que se inyecta en el HTML standalone de print
(§14). Características clave:

- Cada `.page` es exactamente 21cm × 29.7cm (A4) con padding 1cm.
- Las secciones críticas (blue-box, pricing-box, tabla de team) tienen
  `break-inside: avoid` para no cortarse entre páginas.
- Los logos (header) son flex con justify-content space-between, cliente
  izq + Niuro der.
- `body` usa `font-family: var(--font-body)` con tokens importados al
  inicio del CSS.
- `.special-card` (usado por la cláusula de absorción) tiene
  `background: var(--niuro-parchment)`, border navy 1px, padding 24px.

**El agente debe regenerar este CSS** desde los tokens del PDF (header,
blue-box, badges, cards en grid 2-col o 3-col, pricing-box hero, table,
special-card, disclaimer, footer). Para fidelidad 1:1, ver el archivo
original `js/proposal-css.js` en el repo fuente.

---

## 17 · DEPLOY

### Paso 1 · Vercel project

1. Crear cuenta en `vercel.com`.
2. `git push` el repo a GitHub (`TommyNiuro/cotizador-niuro` o similar).
3. En Vercel: `+ New Project` → importar repo.
4. Framework: **Other** (no es Next/Vite). Build command: vacío. Output: `.`.
5. Click `Deploy`. Tras ~10 s queda en `https://{project}.vercel.app`.

### Paso 2 · Vercel KV (Upstash Redis)

1. En el dashboard del proyecto: `Storage` tab → `Create Database` → `KV`.
2. Plan: **Free tier** (10k cmd/día, 256 MB).
3. Tras crear: Connect to project → Vercel auto-inyecta `KV_REST_API_URL` +
   `KV_REST_API_TOKEN` como env vars.
4. Verificar: `Settings → Environment Variables` muestra ambas.

### Paso 3 · Groq API key

1. Ir a `console.groq.com`.
2. Sign in con Google (free, sin tarjeta).
3. `API Keys → Create API Key` → name `cotizador-niuro-prod` → Submit.
4. Copiar la key (empieza con `gsk_`).
5. En Vercel: `Settings → Environment Variables` → `+` →
   - Name: `GROQ_API_KEY`
   - Value: `{tu key}`
   - Environments: Production + Preview + Development.
6. Redeploy: `Deployments` → último → `…` → `Redeploy`.

### Paso 4 · Sentry (opcional)

Si querés observability:

1. Crear proyecto en `sentry.io` (free 5k errors/mes).
2. Browser SDK → copia el DSN.
3. En `index.html`, reemplazar `window.__SENTRY_DSN__ = null;` con
   `window.__SENTRY_DSN__ = "https://...sentry.io/...";`.
4. Commit + push.

### Paso 5 · Verificar deploy

```bash
curl https://{project}.vercel.app/api/health
```

Esperado:

```json
{
  "ok": true,
  "checks": {
    "kv": true,
    "kvLatencyMs": 42,
    "groq": true,
    "models": {
      "deep": "llama-3.3-70b-versatile",
      "fast": "llama-3.1-8b-instant"
    }
  }
}
```

Si `kv: false` → revisar env vars KV.
Si `groq: false` → revisar `GROQ_API_KEY` o el quota (free tier 30 req/min).

### Variables de entorno completas

```bash
# Production (auto-inyectadas por Vercel KV)
KV_REST_API_URL=https://....upstash.io
KV_REST_API_TOKEN=...
KV_URL=redis://...                # opcional, SDK lo usa internamente
KV_REST_API_READ_ONLY_TOKEN=...   # opcional

# Manual
GROQ_API_KEY=gsk_...
```

---

## 18 · ACCEPTANCE TESTS

Tests que tu recreación debe pasar.

### Test 1 · Modal turbo + generación staff-aug sin absorción

```
1. Abrir /
2. Si pide nombre, escribir "Tomás" → Continuar.
3. Sidebar → "+ Nueva propuesta" → Mode Selector aparece.
4. Click "Staff Augmentation".
5. Builder abre con chat. Click botón "Turbo" del chat header.
6. Modal turbo aparece.
7. Pegar en transcripción (>80 chars):
   "Reunión con cliente Finu, fintech mexicano. Buscan Senior Backend con
   Go + Postgres. Pago mensual entre 85k y 95k MXN. Marco es el lead
   técnico, Larissa el sponsor. Quieren arrancar en 4 semanas. No hay
   urgencia de absorción."
8. NO activar el toggle de cláusula.
9. Click "Generar propuesta".

Verificaciones (~30s después):
- Aparece preview con propuesta generada.
- Summary empieza con "Entendemos que Finu..."
- Mínimo 2 menciones de "Finu" en el summary.
- En las primeras 2 cards aparece "menos del 4%" o "filtro de Niuro".
- Roadmap tiene tramos "Arranque", "Primeras entregas", "Integración plena", "Autonomía".
- NO aparece "30/60/90 días", "outsourcing", "reclutamiento" en NINGÚN texto.
- Descargar PDF → la cláusula de absorción NO está en página 5.
```

### Test 2 · Cláusula opcional con 3 cuotas

```
1. Nueva propuesta Staff Aug → Turbo.
2. Pegar transcripción (>80 chars) — cualquiera válida.
3. Toggle "Incluir cláusula" → ON.
4. Click pill "3 cuotas".
5. Generar.
6. Descargar PDF.

Verificaciones:
- En página 5 aparece la cláusula con título "Cláusula de incorporación
  directa al payroll del Cliente".
- Body del (c) dice: "...calculado sobre la tarifa mensual al momento de
  la solicitud, pagadero en 3 cuotas mensuales iguales."
- Body del (d) dice: "...una vez que Niuro haya recibido y confirmado el
  pago completo de las cuotas acordadas."
- Si hay monthlyMin, muestra "Ejemplo aplicado" con:
  - "Compensación por incorporación directa: $X" (= monthlyMin × 12 × 0.17, redondeado)
  - "Forma de pago: 3 cuotas mensuales iguales de $X" (= comp / 3, redondeado)
- En el JSON del proposal en KV: `absorption: { enabled: true, installments: 3 }`.
```

### Test 3 · Voz Niuro sanitizer

```
1. Abrir propuesta existente.
2. En el chat del builder, escribir: "Reescribe el summary para que diga
   que somos una solución robusta y transformadora para potenciar el
   negocio del cliente."
3. Enter.

Verificaciones (~10s después):
- El nuevo summary NO contiene "robusta", "transformadora", "potenciar".
- En su lugar aparecen "sólida", "profunda", "mejorar" (o reescritura equivalente).
- NO hay guion largo (—) en el output.
```

### Test 4 · PDF print-ready

```
1. Generar propuesta completa (con transcript, mode staff-aug, con
   cláusula activa).
2. Click botón "PDF" del topbar.
3. Se abre nueva pestaña con preview en formato A4.
4. fitScript ajusta zoom automáticamente.
5. Dialog de print aparece tras ~300 ms.
6. Cancelar el print dialog (no imprimir, solo verificar visualmente).

Verificaciones:
- 5 páginas A4 exactas (no más, no menos).
- Header de cada página: logo cliente izquierda + logo Niuro derecha.
- Página 1: blue-box con summary + context + badges + highlight.
- Página 5: pricing box hero + risks + cláusula de absorción (si enabled).
- No hay corte raro entre páginas (texto no parte una palabra, blue-box no
  se corta).
- Filename sugerido: "propuesta-staff-aug-{client-slug}.pdf".
- Cerrar el preview tab → cierra solo (afterprint handler).
```

### Test 5 · Health endpoint

```bash
curl https://{deploy-url}/api/health
```

Esperado:

```json
{
  "ok": true,
  "checks": {
    "kv": true,
    "kvLatencyMs": <300,
    "groq": true,
    "models": {
      "deep": "llama-3.3-70b-versatile",
      "fast": "llama-3.1-8b-instant"
    },
    "timestamp": "<ISO date now>"
  }
}
```

Si falla algún check, debugger con runbook (§ del HANDOFF_MASTER si existe).

### Test 6 · Voz dinámica desde Settings

```
1. Ir a Settings → Voz y tono.
2. En "banned" agregar "stakeholder" (separado por coma).
3. Save.
4. Volver a una propuesta → chat → "Reescribe el summary mencionando stakeholders del cliente".
5. Esperar respuesta.

Verificaciones:
- El nuevo summary NO contiene "stakeholder" (debería usar "sponsor" o "responsable").
- `settings:voice` en KV tiene la nueva configuración.
```

### Test 7 · Rate limiting

```bash
# Hacer 35 requests seguidos al mismo endpoint AI
for i in {1..35}; do
  curl -s -o /dev/null -w "%{http_code}\n" \
    https://{deploy-url}/api/parse \
    -X POST -H "Content-Type: application/json" \
    -d '{"step":"client_name","input":"test"}'
done
```

Verificaciones:

- Primeras ~30 responses: `200`.
- Después del límite (10 req/min/IP en bucket 'ai'): `429`.
- Header `Retry-After: <seconds>` en las 429.
- `X-RateLimit-Remaining: 0` y `X-RateLimit-Reset: <epoch>`.

---

## DEUDA SECUNDARIA · cosas a anotar (NO ejecutar)

Mientras escribes la recreación, podés encontrarte cosas que se ven mal
pero NO son parte de este prompt. Anotalas como `[TODO post-recreación]`
y dejá un PR separado:

1. **Mode selector copy**: en `js/mode-selector.jsx` actualmente dice
   "12 meses renovables · absorción 17%" y "Plan 30 / 60 / 90 días
   aterrizado". El feedback Carlos pide actualizar a "Cláusula opcional ·
   17% del valor anualizado" y "Arranque rápido · primeras entregas en
   semanas". 5 min de trabajo, PR aparte.

2. **Templates tab vacía**: en Settings, la tab "Plantillas" todavía no
   tiene UI funcional (placeholder). Funcionalidad futura: armar
   templates de propuesta para diferentes industrias.

3. **Activity feed sin tracking real**: hoy deriva eventos de los
   timestamps de las propuestas. Con auth real se reemplazaría por un
   audit log con userId real (en `audit:global` ya existen los eventos,
   pero la atribución es self-declared).

4. **PDF download Safari**: en Safari el `window.open` puede ser
   bloqueado por popup blocker. La solución pendiente es usar
   `<a download>` blob URL como fallback.

5. **Multi-tenant**: hoy todos los founders ven todas las propuestas. La
   migración a v5 (Next.js + Postgres + Auth.js) introduce `orgId` por
   propuesta y filtro server-side. Fuera de scope para esta recreación.

---

## NOTAS FINALES

Si llegaste hasta acá leyendo el prompt entero, gracias. Lo siguiente:

1. **Empezá por la fase A** (HTML + package.json + vercel.json + estructura
   de carpetas). No escribas una sola línea de JS antes de tener el
   shell del repo listo.
2. **Después fase B** (constantes literales en `api/_lib/llm.js` y
   `api/full-generate.js` + cláusula en `js/templates.js`). Estas son
   las decisiones que el equipo ya tomó — no las reinterpretes.
3. **Después fase C** (UI components: builder + dashboard + analytics).
4. **Al final fase D** (deploy + tests).

Si tenés dudas durante la implementación:

- Reglas de voz / Carlos → este documento es la verdad.
- Shape de datos → §5 `emptyProposal` y §15 KV keys.
- Look visual → §16 tokens y CSS canónico, más el `proposal-css.js` del
  repo fuente si necesitás más detalle.
- Endpoints → §13 schemas.

**Si algo en este prompt contradice tu intuición sobre "buenas prácticas
modernas", la decisión correcta es seguir el prompt.** Tomás ya pagó el
costo de probar las alternativas modernas — sin build, con identidad
self-declared, con Babel-in-browser es la elección consciente para v3.

Buena recreación.

---

_Fin de RECREATION_PROMPT.md · v1.0 · 2026-05-20 · ~3,500 líneas_
_Generado para `https://github.com/TommyNiuro/cotizador-niuro-deploy`_
