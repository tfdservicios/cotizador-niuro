/* Shortcuts globales: registra un único listener y enruta keys a handlers.
 * Uso: window.NiuroShortcuts.register('cmd+k', () => setOpen(true))
 *      en useEffect, devolver el unregister.
 *
 * Match: 'cmd+k', 'ctrl+k', 'mod+k' (cmd en mac, ctrl en pc), 'n', '/', 'esc'
 * Si el target es input/textarea/contentEditable, ignora salvo ESC y mod+*.
 */
(function () {
  const handlers = new Map(); // key -> Set<fn>

  function normalize(combo) {
    return String(combo)
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '')
      .replace(/^command\+/, 'cmd+')
      .replace(/^control\+/, 'ctrl+');
  }

  function matchEvent(event) {
    const parts = [];
    if (event.metaKey) parts.push('cmd');
    if (event.ctrlKey) parts.push('ctrl');
    if (event.altKey) parts.push('alt');
    if (event.shiftKey) parts.push('shift');
    const k = event.key.toLowerCase();
    if (k !== 'meta' && k !== 'control' && k !== 'shift' && k !== 'alt') parts.push(k);
    const direct = parts.join('+');
    const candidates = [direct];
    // 'mod+k' matches cmd+k on mac, ctrl+k on pc
    if (parts[0] === 'cmd' || parts[0] === 'ctrl') {
      candidates.push('mod+' + parts.slice(1).join('+'));
    }
    return candidates;
  }

  function isTypingTarget(e) {
    const t = e.target;
    if (!t) return false;
    if (t.isContentEditable) return true;
    const tag = (t.tagName || '').toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select';
  }

  window.addEventListener(
    'keydown',
    function (e) {
      const combos = matchEvent(e).map(normalize);
      const k = e.key.toLowerCase();
      const isModified = e.metaKey || e.ctrlKey;
      // En inputs: solo permitimos ESC y mod+* (cmd+k típico)
      if (isTypingTarget(e) && !isModified && k !== 'escape') return;
      for (const combo of combos) {
        const set = handlers.get(combo);
        if (!set || !set.size) continue;
        // Si hay handler que acepta el evento, prevenimos default
        let used = false;
        for (const fn of set) {
          try {
            const result = fn(e);
            if (result !== false) used = true;
          } catch (err) {
            (window.NiuroLog || console).error('[shortcuts] ' + combo, err);
          }
        }
        if (used) e.preventDefault();
        // Solo dispara primer combo que matchee con handlers
        break;
      }
    },
    true
  );

  function register(combo, fn) {
    const k = normalize(combo);
    if (!handlers.has(k)) handlers.set(k, new Set());
    handlers.get(k).add(fn);
    return () => unregister(combo, fn);
  }

  function unregister(combo, fn) {
    const k = normalize(combo);
    const set = handlers.get(k);
    if (!set) return;
    set.delete(fn);
    if (set.size === 0) handlers.delete(k);
  }

  window.NiuroShortcuts = { register, unregister };
})();
