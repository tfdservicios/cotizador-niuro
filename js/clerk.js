/* Clerk auth helper · F2.1 del roadmap (P0-3 real auth).
 *
 * Centraliza toda la lógica de Clerk frontend para que app.jsx, api-client.js
 * y otros módulos no tengan que conocer la API de window.Clerk directamente.
 *
 * Comportamiento:
 *  - Si el publishable key sigue siendo el placeholder `__CLERK_PUBLISHABLE_KEY__`
 *    (no se reemplazó en el deploy), Clerk se considera "deshabilitado" y la app
 *    muestra un error: Clerk es requerido desde F2.11.
 *  - Si el pk es válido, Clerk-js se carga desde unpkg, decodifica el FAPI URL
 *    del propio key, y se conecta. La app entonces requiere sign-in para usar.
 *
 * Uso típico desde app.jsx:
 *   const isClerkOn = window.NiuroClerk.isEnabled();
 *   const user = await window.NiuroClerk.ensureLoaded();
 *   if (isClerkOn && !user) window.NiuroClerk.openSignIn();
 *
 * Uso desde api-client.js (cada fetch):
 *   const token = await window.NiuroClerk.getToken();
 *   headers.Authorization = `Bearer ${token}`;  // solo si token != null
 */
(function () {
  'use strict';

  const PLACEHOLDER = '__CLERK_PUBLISHABLE_KEY__';

  function readPublishableKey() {
    // El script tag de Clerk lo lee del atributo data-. Buscamos lo mismo.
    const tag = document.querySelector('script[data-clerk-publishable-key]');
    return tag ? tag.getAttribute('data-clerk-publishable-key') : null;
  }

  function isEnabled() {
    const pk = readPublishableKey();
    if (!pk) return false;
    if (pk === PLACEHOLDER) return false; // sin pk real, modo legacy
    if (window.__CLERK_LOAD_ERROR__) return false; // el script falló al cargar
    return /^pk_(test|live)_/.test(pk);
  }

  // Espera a que window.Clerk esté disponible y cargado.
  // Devuelve la instancia o null si Clerk no está habilitado / falló.
  let _loadPromise = null;
  function ensureLoaded() {
    if (!isEnabled()) return Promise.resolve(null);
    if (_loadPromise) return _loadPromise;
    _loadPromise = (async () => {
      // Esperar a que window.Clerk exista (defer load del script tag)
      const deadline = Date.now() + 10_000; // 10s timeout
      while (!window.Clerk && Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 50));
      }
      if (!window.Clerk) {
        (window.NiuroLog || console).warn('[clerk] timeout esperando window.Clerk');
        return null;
      }
      try {
        await window.Clerk.load();
        return window.Clerk;
      } catch (e) {
        (window.NiuroLog || console).warn('[clerk] Clerk.load() falló:', e);
        return null;
      }
    })();
    return _loadPromise;
  }

  function getUser() {
    if (!isEnabled() || !window.Clerk) return null;
    return window.Clerk.user || null;
  }

  // Returns full display name (fallback al firstName / email / "Usuario").
  function getUserName() {
    const u = getUser();
    if (!u) return null;
    if (u.fullName) return u.fullName;
    if (u.firstName) return u.firstName + (u.lastName ? ' ' + u.lastName : '');
    if (u.username) return u.username;
    if (u.primaryEmailAddress) return u.primaryEmailAddress.emailAddress;
    return 'Usuario';
  }

  // Returns session JWT que se manda como Bearer en /api/* requests.
  // null si no hay sesión activa o Clerk deshabilitado.
  async function getToken() {
    if (!isEnabled() || !window.Clerk) return null;
    try {
      const session = window.Clerk.session;
      if (!session) return null;
      return await session.getToken();
    } catch (e) {
      (window.NiuroLog || console).warn('[clerk] getToken falló:', e);
      return null;
    }
  }

  function isSignedIn() {
    return isEnabled() && !!getUser();
  }

  // Abre el modal de SignIn. Si Clerk no está disponible, no hace nada.
  function openSignIn(opts) {
    if (!isEnabled() || !window.Clerk) return;
    try {
      window.Clerk.openSignIn(opts || {});
    } catch (e) {
      (window.NiuroLog || console).warn('[clerk] openSignIn falló:', e);
    }
  }

  function openSignUp(opts) {
    if (!isEnabled() || !window.Clerk) return;
    try {
      window.Clerk.openSignUp(opts || {});
    } catch (e) {
      (window.NiuroLog || console).warn('[clerk] openSignUp falló:', e);
    }
  }

  function signOut() {
    if (!isEnabled() || !window.Clerk) return Promise.resolve();
    return window.Clerk.signOut();
  }

  // Abre el modal de perfil de usuario (nombre, avatar, seguridad, etc.).
  function openUserProfile(opts) {
    if (!isEnabled() || !window.Clerk) return;
    try {
      window.Clerk.openUserProfile(opts || {});
    } catch (e) {
      (window.NiuroLog || console).warn('[clerk] openUserProfile falló:', e);
    }
  }

  // Monta el UserButton en un elemento HTML (eg. sidebar). Devuelve cleanup fn.
  function mountUserButton(el, opts) {
    if (!isEnabled() || !window.Clerk || !el) return () => {};
    try {
      window.Clerk.mountUserButton(el, opts || {});
      return () => {
        try {
          window.Clerk.unmountUserButton(el);
        } catch (_) {
          /* ignore */
        }
      };
    } catch (e) {
      (window.NiuroLog || console).warn('[clerk] mountUserButton falló:', e);
      return () => {};
    }
  }

  // Listener para cambios de auth (sign-in, sign-out, switch org).
  // El callback recibe el objeto Clerk con .user actualizado.
  function onChange(callback) {
    if (!isEnabled() || !window.Clerk) return () => {};
    return window.Clerk.addListener(callback);
  }

  window.NiuroClerk = {
    isEnabled,
    ensureLoaded,
    getUser,
    getUserName,
    getToken,
    isSignedIn,
    openSignIn,
    openSignUp,
    signOut,
    openUserProfile,
    mountUserButton,
    onChange,
  };
})();
