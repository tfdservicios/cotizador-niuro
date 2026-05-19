/* Cliente API para hablar con los endpoints serverless del cotizador.
   Expone: window.NiuroAPI = { parse, scrape, generate, fullGenerate,
                               clientLogo, listProposals, saveProposal,
                               deleteProposal, isAvailable } */
(function () {
  // En local sin backend (file://, python http.server) no hay /api/.
  // En Vercel sí hay. Detectamos por URL.
  const ORIGIN = window.location.origin;
  const HAS_API = /^https?:/.test(ORIGIN) && !ORIGIN.includes('file://');
  const URL_RE = /https?:\/\/\S+/i;

  async function request(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };

    // F2.1: si Clerk está activo y hay sesión, mandar Authorization: Bearer <jwt>.
    // Si Clerk está deshabilitado (placeholder pk) o usuario no signed-in, el
    // backend acepta requests sin auth header (modo legacy, controlado por
    // CLERK_REQUIRED env var en Vercel). Cuando F2.11 elimine NamePrompt y
    // CLERK_REQUIRED=true esté seteado, esto se vuelve obligatorio.
    try {
      if (window.NiuroClerk && window.NiuroClerk.isEnabled()) {
        const token = await window.NiuroClerk.getToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      (window.NiuroLog || console).warn('[api] getToken falló, sigo sin auth header:', e);
    }

    const init = { method, headers };
    if (body !== undefined && body !== null) init.body = JSON.stringify(body);
    const resp = await fetch(ORIGIN + path, init);
    const text = await resp.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
    if (!resp.ok) {
      const err = new Error(data.error || `HTTP ${resp.status}`);
      err.status = resp.status;
      err.details = data.details;
      throw err;
    }
    return data;
  }

  const postJSON = (path, body) => request('POST', path, body);

  function looksLikeUrl(text) {
    return URL_RE.test(String(text).trim());
  }

  function extractUrl(text) {
    const m = String(text).match(URL_RE);
    return m ? m[0] : null;
  }

  window.NiuroAPI = {
    isAvailable: HAS_API,
    looksLikeUrl,
    extractUrl,

    async parse(step, input, context) {
      return postJSON('/api/parse', { step, input, context });
    },

    async scrape(url) {
      return postJSON('/api/scrape', { url });
    },

    async generate(proposal) {
      return postJSON('/api/generate', { proposal });
    },

    async fullGenerate({ transcript, notes, mode }) {
      return postJSON('/api/full-generate', { transcript, notes, mode });
    },

    async clientLogo({ name, website, country }) {
      return postJSON('/api/client-logo', { name, website, country });
    },

    // ===== CRUD propuestas (KV storage compartido) =====
    async listProposals() {
      const r = await request('GET', '/api/proposals');
      return r.items || [];
    },

    async saveProposal(proposal) {
      // POST si no hay id (crea + asigna id), PUT si hay id (upsert)
      if (proposal && proposal.id) {
        const r = await request('PUT', `/api/proposals/${encodeURIComponent(proposal.id)}`, {
          proposal,
        });
        return r.proposal;
      }
      const r = await request('POST', '/api/proposals', { proposal });
      return r.proposal;
    },

    async deleteProposal(id) {
      if (!id) return false;
      const r = await request('DELETE', `/api/proposals/${encodeURIComponent(id)}`);
      return !!r.ok;
    },

    // ===== Settings KV (voice, entities, fx_overrides, views:*) =====
    async getSetting(key, fallback = null) {
      try {
        const r = await request('GET', `/api/settings?key=${encodeURIComponent(key)}`);
        return r.value != null ? r.value : fallback;
      } catch {
        return fallback;
      }
    },

    async getAllSettings(prefix = '') {
      try {
        const r = await request(
          'GET',
          `/api/settings${prefix ? `?prefix=${encodeURIComponent(prefix)}` : ''}`
        );
        return r.settings || {};
      } catch {
        return {};
      }
    },

    async saveSetting(key, value) {
      const r = await request('PUT', '/api/settings', { key, value });
      return r.value;
    },

    // ===== Health (KV + Groq status) =====
    async getHealth() {
      try {
        return await request('GET', '/api/health');
      } catch (e) {
        return { ok: false, error: e.message };
      }
    },

    // ===== Refine (AI partial edit) =====
    async refine(proposal, instruction) {
      return postJSON('/api/refine', { proposal, instruction });
    },

    // ===== Version Snapshots =====
    async listSnapshots(proposalId) {
      if (!proposalId) return [];
      try {
        const r = await request('GET', `/api/snapshots?id=${encodeURIComponent(proposalId)}`);
        return r.snapshots || [];
      } catch {
        return [];
      }
    },

    async getSnapshot(proposalId, snapshotKey) {
      const r = await request(
        'GET',
        `/api/snapshots?id=${encodeURIComponent(proposalId)}&key=${encodeURIComponent(snapshotKey)}`
      );
      return r.data || null;
    },

    async saveSnapshot(proposalId, name, proposal) {
      return postJSON(`/api/snapshots?id=${encodeURIComponent(proposalId)}`, {
        name,
        snapshot: proposal,
      });
    },

    async deleteSnapshot(proposalId, snapshotKey) {
      return request(
        'DELETE',
        `/api/snapshots?id=${encodeURIComponent(proposalId)}&key=${encodeURIComponent(snapshotKey)}`
      );
    },
  };
})();
