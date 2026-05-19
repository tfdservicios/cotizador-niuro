# Cotizador Niuro · Runbook de incidentes

> Procedimientos rápidos para incidentes comunes. Última actualización: 2026-05-19.

## Quick links

- **Producción**: https://cotizador-niuro.vercel.app
- **Health**: https://cotizador-niuro.vercel.app/api/health
- **Vercel dashboard**: https://vercel.com/niuro-mexicos-projects/cotizador-niuro
- **Repo**: https://github.com/TommyNiuro/cotizador-niuro
- **Groq console** (API key + uso): https://console.groq.com
- **Upstash / Vercel KV**: dashboard de Vercel → Storage
- **Sentry** (cuando esté configurado): https://sentry.io/organizations/niuro/projects/cotizador-niuro

---

## 1. La app no carga (pantalla blanca o "Cargando…")

### Diagnóstico

```bash
# ¿El sitio responde?
curl -sI https://cotizador-niuro.vercel.app | head -3
# Esperado: HTTP/2 200

# ¿Health endpoint responde?
curl -s https://cotizador-niuro.vercel.app/api/health | jq
# Esperado: { ok: true, checks: { kv: true, groq: true } }
```

### Causas comunes

- **unpkg.com caído** → React/Babel/DOMPurify no cargan. Mira Twitter de unpkg o `https://status.cloudflare.com`. Cero acción del lado nuestro; esperar.
- **KV caído** → backend no responde. Ver sección 3.
- **Deploy roto** → último merge introdujo bug. Ver sección 2.

### Acción

1. Mirá DevTools → Console del browser. Errores de SRI mismatch → un script de CDN cambió y nuestros hashes están viejos. Recalcular con:
   ```bash
   curl -sL <url-cdn> | openssl dgst -sha384 -binary | openssl base64 -A
   ```
   Actualizar `index.html`.
2. Si console muestra errores 4xx/5xx de `/api/*`, ir a sección 3 o 4 según el endpoint.

---

## 2. Rollback de deploy

Vercel mantiene los últimos 100 deploys. Cualquiera se puede activar al instante:

1. **Dashboard Vercel** → proyecto → Deployments.
2. Buscar el último deploy `Ready` previo al actual.
3. Menú `...` → **Instant Rollback**.
4. Confirmar.
5. La URL de producción apunta al deploy antiguo en ~10s.

Para revertir el commit que causó el incidente:

```bash
git checkout main
git revert <commit-sha>
git push origin main
```

Esto crea un nuevo commit que deshace el anterior. Vercel deploya automáticamente.

**Cuándo NO hacer rollback**: si el bug es de datos (corrupción en KV), rollback NO arregla el problema. Ir a sección 3.

---

## 3. KV (Upstash Redis) está caído o corrupto

### Síntomas

- `/api/health` devuelve `{ checks: { kv: false } }`.
- Dashboard muestra "Trabajando en modo local" banner.
- Auto-save falla con error 500.
- Listado de propuestas vacío (pero los seeds locales siguen apareciendo).

### Diagnóstico

```bash
# KV ping desde producción
curl -s https://cotizador-niuro.vercel.app/api/health | jq '.checks.kv'
# Si false → ver Upstash dashboard
```

### Acción si Upstash está down (problema de proveedor)

- Mirá https://status.upstash.com.
- Cero acción de nuestro lado. El fallback in-memory de `api/_lib/kv.js` se activa automáticamente — los usuarios pueden seguir editando localmente, pero los cambios no se persisten.
- Cuando Upstash vuelva, hay que avisar al equipo: los cambios que hicieron durante el downtime NO se guardaron.

### Acción si KV está corrupto (caso raro)

Síntomas: las propuestas aparecen / desaparecen aleatoriamente, sorted set `proposals:idx` desfasado vs keys `proposal:*`.

```bash
# Inspeccionar via CLI (necesitás KV_REST_API_URL y KV_REST_API_TOKEN exportados)
curl -X POST $KV_REST_API_URL/get/proposals:idx \
  -H "Authorization: Bearer $KV_REST_API_TOKEN"

# Reconstruir índice manualmente:
# 1. SCAN todas las keys proposal:*
# 2. ZADD cada ID al sorted set proposals:idx con score = updatedAt
```

Script de reconstrucción: TODO crear `scripts/rebuild-index.mjs`.

---

## 4. Groq API caído o quota agotada

### Síntomas

- `/api/health` devuelve `{ checks: { groq: false } }`.
- Endpoints AI (`/api/full-generate`, etc.) responden 500 con "GROQ_API_KEY no configurada" o timeouts.
- Frontend muestra "AI generation failed" en toasts.

### Diagnóstico

```bash
# Tu quota Groq actual
# Dashboard: console.groq.com → API Keys

# Test directo a Groq
curl https://api.groq.com/openai/v1/models \
  -H "Authorization: Bearer $GROQ_API_KEY"
```

### Acción si la quota se agotó

- Free tier: 30 req/min global. Si 3 founders están generando en paralelo, esperar 1 min.
- Si se agotó la quota diaria (~14,400 req/día): esperar 24h o pagar.
- Mitigación: rate limit ya bloquea token burn externo (10/min/IP en endpoints AI, configurado en `api/_lib/ratelimit.js`).

### Acción si Groq cambia API key

1. Dashboard Vercel → Project → Settings → Environment Variables.
2. Reemplazar `GROQ_API_KEY`.
3. Redeploy: dashboard → Deployments → más reciente → `...` → Redeploy.

---

## 5. Token burn (alguien ataca endpoints AI)

### Detección

- Pico súbito en logs de Vercel Functions (`vercel logs`).
- Quota Groq se quema en minutos.
- Sentry alerta de errores 429 en masa (si DSN configurado).

### Acción inmediata

1. **Bloquear IP atacante en Vercel Firewall** (Pro plan necesario). Dashboard → Security.
2. **Si no hay Pro plan**: bajar el rate limit en `api/_lib/ratelimit.js` (de 10 → 3 req/min/IP), push, deploy.
3. **Rotar GROQ_API_KEY** en console.groq.com + actualizar env var Vercel.
4. **Habilitar Cloudflare Access** (F1.4 pendiente) para evitar próximos.

---

## 6. PII filtrada en commits viejos del repo

Si descubrís que el repo se hizo público y hay PII histórica (RUTs, emails, teléfonos de clientes), seguí el procedimiento BFG documentado en `QUICK-WIN-1/README.md` líneas 215-247.

**Importante**: reescribir historia git requiere coordinar con todos los colaboradores (cada uno tiene que `git fetch && git reset --hard origin/main` después del push forzado).

Y notificar a los clientes afectados por escrito.

---

## 7. Sentry recibe error rate alto

Cuando esté configurado:

1. Dashboard Sentry → Issues.
2. Filtrar por `last 1h`.
3. Identificar el patrón (mismo error multiple veces? mismo usuario? mismo browser?).
4. Si es regresión post-deploy: rollback (sección 2).
5. Si es bug de un user específico: contactar y pedir reproducción.

---

## 8. Vercel build falla

Logs: dashboard del PR/deployment.

Causas comunes:

- `npm install --omit=optional` falla → verificar que `package-lock.json` está commiteado.
- Imports relativos rotos → typo en path.
- Variable env faltante → verificar `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `GROQ_API_KEY` en Settings → Environment Variables (deben estar en Production + Preview + Development).

---

## 9. Snapshot mal restaurado

Síntoma: founder restauró un snapshot y perdió cambios recientes.

Acción:

- Los snapshots viven en KV con keys `snapshot:{proposalId}:{ts}`. Listar todos:
  ```bash
  # via API
  curl -s "https://cotizador-niuro.vercel.app/api/snapshots?id={proposalId}" | jq
  ```
- Restaurar un snapshot específico vía API:
  ```bash
  curl -X PUT "https://cotizador-niuro.vercel.app/api/proposals/{proposalId}" \
    -H 'content-type: application/json' \
    -d "{\"proposal\": $(curl -s \".../api/snapshots?id={proposalId}&key={snapKey}\" | jq '.data')}"
  ```

---

## 10. Performance degradado

### Diagnóstico

```bash
# Lighthouse desde Chrome DevTools sobre la URL de prod
# o
npx unlighthouse-cli https://cotizador-niuro.vercel.app
```

### Tier 1 (fácil, ya hecho en F0):

- React production: ✓
- Cache HTTP correcto: ✓ (max-age=300 en /js, immutable en /assets)
- CSP / HSTS: ✓

### Tier 2 (pendiente F3):

- Babel-in-browser sigue ~1-2s de compile cost por pageload. Migrar a Vite build elimina esto.
- CSS de 116KB sin tree-shake. Migrar a Tailwind reduce 80%+.

---

## Notas

- **Cualquier comando con `--force`, `git filter-repo`, `bfg`, o que toque KV write requiere confirmar con Tomás antes de ejecutar.**
- **Nunca rotar API keys sin avisar al equipo** — el deploy puede tardar 30s y todos los founders ven errores en ese intervalo.
- **Mantener este RUNBOOK actualizado** cuando aparezca un incidente nuevo o cambien procedimientos.
