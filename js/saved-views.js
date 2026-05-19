/* Saved views: filtros pre-armados para el dashboard.
 * Built-in + custom (custom persiste en KV `settings:views:${userName}`).
 *
 * View shape:
 *  { id, label, builtin: true|false, filter: (proposal, ctx) => boolean }
 *
 * ctx = { userName, now }
 */
(function () {
  const DAY = 86400000;

  function withinDays(iso, days) {
    if (!iso) return false;
    const t = new Date(iso).getTime();
    if (Number.isNaN(t)) return false;
    return Date.now() - t <= days * DAY;
  }

  function startOfQuarter(now = new Date()) {
    const q = Math.floor(now.getMonth() / 3);
    return new Date(now.getFullYear(), q * 3, 1).toISOString().slice(0, 10);
  }

  const BUILTIN = [
    {
      id: 'all',
      label: 'Todas',
      builtin: true,
      filter: () => true,
    },
    {
      id: 'mine',
      label: 'Mis propuestas',
      builtin: true,
      filter: (p, ctx) =>
        p.owner && ctx.userName && p.owner.toLowerCase() === ctx.userName.toLowerCase(),
    },
    {
      id: 'pending_week',
      label: 'Pendientes esta semana',
      builtin: true,
      filter: (p) =>
        p.status !== 'signed' &&
        p.status !== 'lost' &&
        p.status !== 'archived' &&
        withinDays(p.updatedAt, 7),
    },
    {
      id: 'sprints_active',
      label: 'Sprints activos',
      builtin: true,
      filter: (p) => p.mode === 'sprint' && p.status === 'sent',
    },
    {
      id: 'signed_quarter',
      label: 'Firmadas Q actual',
      builtin: true,
      filter: (p) => {
        if (p.status !== 'signed') return false;
        const since = startOfQuarter();
        return (p.updatedAt || p.createdAt || '') >= since;
      },
    },
  ];

  function apply(view, proposals, ctx = {}) {
    if (!view || !view.filter) return proposals;
    const full = { now: new Date(), ...ctx };
    return proposals.filter((p) => view.filter(p, full));
  }

  window.NiuroSavedViews = { BUILTIN, apply };
})();
