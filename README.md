# Cotizador Niuro

Cotizador interno de propuestas comerciales para [Niuro](https://niuro.io). Arma propuestas de **Staff Augmentation** y **Project Sprint** con voz Niuro, precio cerrado o mensual, y export a HTML / PDF listo para enviar al cliente.

> Founder a founder, no consultora. Primera persona plural. Cero guion largo.

---

## Qué hace

- **Dashboard** con todas las propuestas históricas, filtros por modo (Staff Aug / Sprint) y estado (borrador / enviada / firmada / perdida).
- **Builder paso a paso** con chat: el cotizador pregunta cliente, industria, país, rol, pricing, transcripción y notas. Vas viendo la propuesta armarse en vivo en el panel derecho.
- **Generación con IA** (Groq Llama 3.3 70B): lee la transcripción de la reunión y genera contexto, cards de objetivo, scope, gobernanza, roadmap y riesgos respetando la voz Niuro.
- **Plantilla editorial v4** print-ready (Cmd+P → PDF) con jerarquía Fraunces + Host Grotesk + Inter + JetBrains Mono.
- **Checklist de revisión** automático: marca pendientes críticos antes de enviar.
- **Ajustes**: plantillas embebidas, equipo, razones sociales, voz y tono, IA.

---

## Stack

| Capa         | Tecnología                                                           |
| ------------ | -------------------------------------------------------------------- |
| UI           | React 18.3 (CDN) + Babel standalone (in-browser JSX)                 |
| Estilos      | CSS variables · Niuro design tokens                                  |
| Tipografía   | Fraunces · Host Grotesk · Inter · JetBrains Mono                     |
| IA           | `window.claude.complete` (Groq Llama 3.3 70B) cuando está disponible |
| Hosting      | Static site en Vercel                                                |
| Persistencia | `window` global (in-memory) — sin backend                            |

Es intencionalmente un static site sin build. Cero dependencias npm, cero pipeline. Si en el futuro el equipo lo quiere migrar a Vite + TS, está estructurado para portarse limpio (cada `.jsx` expone componentes en `window.NiuroX`).

---

## Estructura

```
.
├── index.html              # Carga React + Babel y los módulos en orden
├── tokens/
│   └── niuro-tokens.css    # Design tokens (colores, fuentes) source of truth
├── styles/
│   ├── platform.css        # Chrome de la app (sidebar, dashboard, builder)
│   └── proposal-template.css  # CSS de la plantilla (ref, no se sirve)
├── js/
│   ├── data.js             # Seed de propuestas históricas + helpers
│   ├── proposal-css.js     # CSS de la plantilla inlineado para iframe srcDoc
│   ├── templates.js        # Render HTML de Staff Aug + Sprint + checklist
│   ├── components.jsx      # Iconos + Sidebar + StatusBadge + ModePill
│   ├── dashboard.jsx       # Lista de propuestas + filtros + stats
│   ├── mode-selector.jsx   # Modal "Staff Aug vs Sprint" al crear nueva
│   ├── builder.jsx         # Chat + preview live + checklist
│   ├── settings.jsx        # Tabs de ajustes + Equipo
│   └── app.jsx             # Router + estado global
└── assets/                 # Logos Niuro (SVG)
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

# Opción 3: VS Code Live Server extension
```

Abre `http://localhost:5173`. Listo.

---

## URL para el equipo

**https://cotizador-niuro.vercel.app** — link público, sin login, listo para que los founders entren.

---

## Para el equipo (founders/MDs)

Si alguien del equipo te pasó este link, así funciona:

1. **Abre** https://cotizador-niuro.vercel.app (es público, sin login).
2. **Identifícate**: al primer load aparece un modal "¿Cómo te llamas?". Tu nombre se queda guardado en tu navegador (no es auth real, solo sirve para marcar tus propuestas en el dashboard).
3. **Dashboard compartido**: todas las propuestas que crea cualquier founder aparecen acá. Filtrá por modo, autor, estado.
4. **Nueva propuesta** (botón arriba a la derecha o shortcut `N`): elige Staff Aug o Sprint.
5. **Modo turbo**: pega la transcripción de Granola/Fireflies/Otter + opcional sube el logo del cliente → la IA arma toda la propuesta en 10-30s.
6. **Auto-save**: cada cambio que hagas se guarda solo. Mira el indicador "Guardado · hace 2s" en el topbar.
7. **Descargar PDF**: botón arriba a la derecha. Abre print dialog, elige "Guardar como PDF".

**Importante**:

- Todas las propuestas son visibles para todos los founders. No es privado.
- Si vas a borrar algo, asegúrate. No hay undo.
- El link es público: no lo compartas fuera del equipo.

---

## Infraestructura en prod (ya configurada)

Setup hecho una sola vez por Tomás (vía Claude Cowork + Chrome MCP):

- **Deployment Protection**: desactivada → URL pública sin SSO.
- **Storage**: Upstash for Redis (plan Free, 500K commands/mes) conectado al proyecto en Production + Preview + Development. Env vars `KV_REST_API_URL`, `KV_REST_API_TOKEN` (y compañía) auto-inyectadas. Compatible con `@vercel/kv`.
- **Custom domain**: `cotizador-niuro.vercel.app` (Vercel-managed, SSL automático).
- **Verificación**: `GET /api/proposals` devuelve `{ ok: true, kv: true }` → backend real, no fallback in-memory.

---

## Deploy

### Producción (Vercel)

Cada push a `main` deploya automáticamente. Para forzar un deploy manual:

```bash
vercel --prod
```

### Preview (Vercel)

Cada PR genera un deploy preview. La URL aparece en el comentario automático del bot de Vercel.

### Configuración Vercel

Definida en `vercel.json`:

- `cleanUrls: true` (sin `.html` en URLs)
- Cache de `assets/` por 1 año (immutable)
- Cache de `js/` y `styles/` por 5 min (must-revalidate) para iterar rápido en producción
- Headers de seguridad: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`

---

## Sistema de diseño

### Paleta Niuro

| Token                | Hex       | Uso                                                    |
| -------------------- | --------- | ------------------------------------------------------ |
| `--niuro-navy`       | `#050F41` | Texto principal, sidebar, secciones oscuras            |
| `--niuro-gold`       | `#FFD166` | CTAs, accents, highlights                              |
| `--niuro-blue`       | `#6694FF` | Secondary accent, links                                |
| `--niuro-cobalt`     | `#3B5FE5` | Accent editorial, italic en títulos                    |
| `--niuro-warm-white` | `#FAF9F5` | Background default (nunca `#FFFFFF` puro como page bg) |
| `--niuro-parchment`  | `#F5F0E8` | Card bg, surfaces alternas                             |

### Tipografía

- **Fraunces** (display serif) — títulos editoriales, summary del blue-box, cifras del pricing
- **Host Grotesk** (heading sans) — h1-h6, subtítulos, etiquetas
- **Inter** (body sans) — texto largo, cards, tablas
- **JetBrains Mono** (mono) — eyebrows, fechas, tags, código

### Voz de Niuro

Reglas no negociables que el cotizador respeta al generar narrativa:

- Primera persona plural (`nosotros`, `proponemos`).
- Tono founder a founder, cercano, directo. Vulnerable cuando cabe.
- **NUNCA** usa: guion largo (`—`), `potenciar`, `robusto`, `transformador`, `seamless`, `sinergias`, `crucial`, `llevar al siguiente nivel`, `adicionalmente`, `leverage`, `empower`, `en resumen`, `profundamente`, `sin lugar a dudas`, `soluciones innovadoras`.
- Cards: máximo 35 palabras y 2 frases por descripción.
- Si falta un dato, escribe `Pendiente por confirmar`. **Nunca inventes** datos del cliente.

Estas reglas viven en el system prompt del builder (`builder.jsx → handleGenerate`) y en el tab "Voz y tono" de Ajustes.

---

## Plantilla v4 Editorial — qué cambió vs v3

La plantilla actual (`proposal-css.js`) es v4. Cambios clave vs v3:

- **Hero del documento** rediseñado: eyebrow cobalt mono con tracking + título grande Fraunces serif (rol como protagonista) + sub Host Grotesk con metadata del cliente.
- **Blue-box** con accent dorado lateral, header con dot dorado glow, summary en Fraunces 15px (antes Inter 11px justify).
- **Badges color-coded** por categoría: cobalt (industria), gold (modo), neutral (rol), parchment (país), green (urgencia).
- **Pricing-box hero** con gradientes radiales sutiles cobalt+gold sobre navy, cifra Fraunces 28px, eyebrow gold mono.
- **Section titles** Fraunces 18px con border-bottom (antes Host Grotesk 13px sin separador).
- **Footer paginado** `NIURO · PROPUESTA COMERCIAL` en cada página.
- **Tablas** con headers parchment uppercase mono y cebreado sutil cream/paper.
- **Bug fix**: doble escape de HTML en badges (`Retail &amp; Data` → `Retail & Data`).

---

## Roadmap

- [ ] Migrar a Vite + TS (build optimizado, type safety en `templates.js`).
- [ ] Persistencia real (Supabase / D1) para que las propuestas no vivan solo en memoria.
- [ ] Auth (Google SSO con Workspace de Niuro) para multi-AE.
- [ ] Export directo a PDF server-side (sin depender de Cmd+P del usuario).
- [ ] Webhook a HubSpot al firmar una propuesta.
- [ ] Versionar plantillas (poder ver propuestas viejas con su CSS original).
- [ ] Razones sociales dinámicas según país del cliente.

---

## Decisiones de arquitectura

- **Sin backend**: el cotizador es una herramienta interna que el equipo comercial corre en su browser. Las propuestas seed están hardcoded en `js/data.js`. Si en el futuro se requiere persistencia, ver Roadmap.
- **React via CDN + Babel in-browser**: trade-off explícito. El warning de "Babel in-browser is not for production" es esperado — la herramienta es interna y la conveniencia de cero-build supera el cost de performance hasta que llegue migración formal.
- **Templates en JS string vs `<template>`**: usamos JS strings porque el preview vive en `<iframe srcDoc>` con origen opaco. Templates HTML no se podrían cargar relativo al padre.
- **Sin npm**: cero dependencias gestionadas. Toda dependencia entra por CDN con SRI hash.
- **Datos sensibles fuera del repo**: la carpeta `uploads/` (con propuestas reales y datos de clientes) está en `.gitignore`.

---

## Contribuir

Esto es un repo privado interno de Niuro. Para cambios:

1. Branch desde `main`: `git checkout -b mejora/nombre-corto`.
2. Cambios. Si tocas la plantilla, edita **ambos** `proposal-template.css` y `proposal-css.js` (o regenera el segundo desde el primero).
3. Verifica visualmente abriendo `http://localhost:5173` y abriendo cualquier propuesta seed.
4. PR a `main`. Vercel genera preview automático.
5. Merge tras review.

### Reglas no negociables al editar

- **Voz Niuro**: cualquier texto editorial nuevo respeta las palabras prohibidas (ver sección "Voz de Niuro" arriba).
- **Sin guion largo**: usa puntos, comas, dos puntos, paréntesis.
- **Print-ready**: cualquier nuevo bloque visual debe llevar `break-inside: avoid; page-break-inside: avoid`.
- **`Pendiente por confirmar`** como placeholder, nunca datos inventados.

---

## Créditos

- Diseño y voz: **Tomás Ffrench-Davis** (MD Niuro México).
- Implementación: bundle exportado de Claude Design + iteración asistida.
- Tipografías: Fraunces (Stephen Nixon), Host Grotesk (Source Foundry), Inter (Rasmus Andersson), JetBrains Mono.

---

## Licencia

Privado · © Niuro · todos los derechos reservados.
