/* global React */
/* Command Palette ⌘K · estilo Linear/Vercel.
 * Resultados: propuestas (cliente, autor, rol) + comandos globales.
 * Keyboard: ↑↓ navega, Enter ejecuta, ESC cierra.
 */
const { useState, useEffect, useMemo, useRef } = React;

function CommandPalette({ open, onClose, proposals, setRoute, openNewProposal, openUserProfile }) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const COMMANDS = useMemo(
    () => [
      {
        id: 'new-staff',
        label: 'Nueva propuesta · Staff Augmentation',
        hint: 'N',
        icon: '+',
        action: () => openNewProposal('staff-aug'),
      },
      {
        id: 'new-sprint',
        label: 'Nueva propuesta · Project Sprint',
        hint: '⇧N',
        icon: '+',
        action: () => openNewProposal('sprint'),
      },
      {
        id: 'go-dashboard',
        label: 'Ir a Propuestas',
        hint: '⌘1',
        icon: '▤',
        action: () => setRoute({ name: 'dashboard' }),
      },
      {
        id: 'go-team',
        label: 'Ir a Equipo',
        hint: '⌘2',
        icon: '◍',
        action: () => setRoute({ name: 'team' }),
      },
      {
        id: 'go-settings',
        label: 'Ir a Ajustes',
        hint: '⌘,',
        icon: '⚙',
        action: () => setRoute({ name: 'settings' }),
      },
      {
        id: 'user-profile',
        label: 'Abrir mi perfil',
        hint: '',
        icon: '@',
        action: () => openUserProfile?.(),
      },
    ],
    [setRoute, openNewProposal, openUserProfile]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [
        { type: 'section', label: 'Acciones rápidas' },
        ...COMMANDS.slice(0, 5).map((c) => ({ type: 'command', ...c })),
        { type: 'section', label: 'Propuestas recientes' },
        ...(proposals || []).slice(0, 5).map((p) => ({
          type: 'proposal',
          id: p.id,
          label: p.client?.name || 'Sin cliente',
          sublabel: `${p.title || p.role || ''} · ${p.owner || 'Anónimo'}`,
          icon: (p.client?.name || '?').charAt(0).toUpperCase(),
          action: () => setRoute({ name: 'builder', proposalId: p.id }),
        })),
      ];
    }
    // Match propuestas
    const matchedProposals = (proposals || [])
      .filter((p) => {
        const hay = [p.client?.name, p.client?.industry, p.role, p.title, p.owner]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 8)
      .map((p) => ({
        type: 'proposal',
        id: p.id,
        label: p.client?.name || 'Sin cliente',
        sublabel: `${p.title || p.role || ''} · ${p.owner || 'Anónimo'}`,
        icon: (p.client?.name || '?').charAt(0).toUpperCase(),
        action: () => setRoute({ name: 'builder', proposalId: p.id }),
      }));
    // Match comandos
    const matchedCommands = COMMANDS.filter((c) => c.label.toLowerCase().includes(q)).map((c) => ({
      type: 'command',
      ...c,
    }));
    const out = [];
    if (matchedProposals.length) {
      out.push({ type: 'section', label: 'Propuestas' });
      out.push(...matchedProposals);
    }
    if (matchedCommands.length) {
      out.push({ type: 'section', label: 'Comandos' });
      out.push(...matchedCommands);
    }
    if (!out.length) {
      out.push({ type: 'empty', label: `No hay resultados para "${query}"` });
    }
    return out;
  }, [query, proposals, COMMANDS]);

  const selectable = results.filter((r) => r.type === 'proposal' || r.type === 'command');
  const activeItem = selectable[Math.max(0, Math.min(activeIdx, selectable.length - 1))];

  useEffect(() => {
    if (activeIdx >= selectable.length) setActiveIdx(0);
  }, [results.length]);

  function onKey(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (selectable.length ? (i + 1) % selectable.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) =>
        selectable.length ? (i - 1 + selectable.length) % selectable.length : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeItem && activeItem.action) {
        activeItem.action();
        onClose();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  }

  if (!open) return null;

  // Scroll active into view
  useEffect(() => {
    if (!listRef.current) return;
    const el = listRef.current.querySelector('.cmdk-item.active');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, query]);

  // Build flat indexed list para resaltar el activo
  let runningIdx = -1;
  const renderItem = (r, i) => {
    if (r.type === 'section')
      return (
        <div key={`s-${i}`} className="cmdk-section">
          {r.label}
        </div>
      );
    if (r.type === 'empty')
      return (
        <div key="empty" className="cmdk-empty">
          {r.label}
        </div>
      );
    runningIdx++;
    const idx = runningIdx;
    const isActive = activeItem && selectable[idx] === r;
    return (
      <button
        key={r.id || `i-${i}`}
        type="button"
        className={`cmdk-item ${isActive ? 'active' : ''}`}
        onClick={() => {
          r.action && r.action();
          onClose();
        }}
        onMouseEnter={() => setActiveIdx(idx)}
      >
        <span className="cmdk-icon">{r.icon}</span>
        <span className="cmdk-labels">
          <span className="cmdk-label">{highlight(r.label, query)}</span>
          {r.sublabel && <span className="cmdk-sublabel">{r.sublabel}</span>}
        </span>
        {r.hint && <span className="cmdk-hint">{r.hint}</span>}
      </button>
    );
  };

  return (
    <div
      className="cmdk-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmdk-modal">
        <div className="cmdk-input-wrap">
          <span className="cmdk-search-icon">⌕</span>
          <input
            ref={inputRef}
            className="cmdk-input"
            placeholder="Buscar propuestas o comandos…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKey}
          />
          <kbd className="cmdk-esc">ESC</kbd>
        </div>
        <div className="cmdk-list" ref={listRef}>
          {results.map(renderItem)}
        </div>
        <div className="cmdk-footer">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> navegar
          </span>
          <span>
            <kbd>↵</kbd> abrir
          </span>
          <span>
            <kbd>esc</kbd> cerrar
          </span>
        </div>
      </div>
    </div>
  );
}

function highlight(text, query) {
  if (!query) return text;
  const t = String(text);
  const q = query.trim().toLowerCase();
  const idx = t.toLowerCase().indexOf(q);
  if (idx < 0) return t;
  return (
    <>
      {t.slice(0, idx)}
      <mark>{t.slice(idx, idx + q.length)}</mark>
      {t.slice(idx + q.length)}
    </>
  );
}

window.NiuroCommandPalette = CommandPalette;
