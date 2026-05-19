/* global React */
/* Activity feed lateral. Eventos derivados de propuestas (createdAt, updatedAt, status).
 * No requiere tracking server-side: leemos timestamps que ya están en KV.
 */
const { useMemo } = React;

function relTime(iso) {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const diff = Date.now() - t;
  const sec = Math.round(diff / 1000);
  if (sec < 60) return 'ahora';
  const min = Math.round(sec / 60);
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24);
  if (d === 1) return 'ayer';
  if (d < 7) return `hace ${d} d`;
  return new Date(t).toLocaleDateString('es', { day: 'numeric', month: 'short' });
}

function buildEvents(proposals) {
  const events = [];
  (proposals || []).forEach((p) => {
    const who = p.owner || 'Anónimo';
    const client = p.client?.name || 'Sin cliente';
    if (p.createdAt) {
      events.push({
        id: `${p.id}-created`,
        type: 'created',
        at: p.createdAt,
        who,
        client,
        proposalId: p.id,
        verb: 'creó',
        emoji: '✦',
      });
    }
    if (p.updatedAt && p.updatedAt !== p.createdAt) {
      events.push({
        id: `${p.id}-updated`,
        type: 'updated',
        at: p.updatedAt,
        who,
        client,
        proposalId: p.id,
        verb: 'editó',
        emoji: '✎',
      });
    }
    if (p.status === 'signed') {
      events.push({
        id: `${p.id}-signed`,
        type: 'signed',
        at: p.signedAt || p.updatedAt || p.createdAt,
        who,
        client,
        proposalId: p.id,
        verb: 'firmó',
        emoji: '★',
      });
    } else if (p.status === 'sent') {
      events.push({
        id: `${p.id}-sent`,
        type: 'sent',
        at: p.sentAt || p.updatedAt || p.createdAt,
        who,
        client,
        proposalId: p.id,
        verb: 'envió',
        emoji: '→',
      });
    }
  });
  events.sort((a, b) => (b.at || '').localeCompare(a.at || ''));
  return events.slice(0, 40);
}

function ActivityFeed({ open, onClose, proposals, setRoute }) {
  const events = useMemo(() => buildEvents(proposals), [proposals]);

  if (!open) return null;

  return (
    <>
      <div className="activity-backdrop" onClick={onClose}></div>
      <aside className="activity-drawer">
        <div className="activity-header">
          <div>
            <div className="activity-eyebrow">Actividad reciente</div>
            <h3>Últimos {events.length} eventos</h3>
          </div>
          <button className="activity-close" onClick={onClose} aria-label="Cerrar">
            ×
          </button>
        </div>
        <div className="activity-list">
          {events.length === 0 ? (
            <div className="activity-empty">Aún no hay actividad. Crea tu primera propuesta.</div>
          ) : (
            events.map((ev) => (
              <button
                key={ev.id}
                className={`activity-item activity-${ev.type}`}
                onClick={() => {
                  setRoute && setRoute({ name: 'builder', proposalId: ev.proposalId });
                  onClose();
                }}
              >
                <span className="activity-emoji" aria-hidden="true">
                  {ev.emoji}
                </span>
                <div className="activity-body">
                  <div className="activity-line">
                    <strong>{ev.who}</strong> {ev.verb} <em>{ev.client}</em>
                  </div>
                  <div className="activity-time">{relTime(ev.at)}</div>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>
    </>
  );
}

// Export count del último día para badge en topbar
ActivityFeed.countLastDay = function (proposals) {
  const evs = buildEvents(proposals);
  const cutoff = Date.now() - 86400000;
  return evs.filter((e) => new Date(e.at || 0).getTime() > cutoff).length;
};

window.NiuroActivityFeed = ActivityFeed;
