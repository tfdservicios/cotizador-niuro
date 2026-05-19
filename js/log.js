/* Niuro client-side logger · F1.9 del roadmap (P2-4).
 *
 * Wrappea console.warn/error con guard de entorno + integración con Sentry si está
 * inicializado. Reemplaza llamadas crudas a console.warn/error en el frontend para:
 *   1. Silenciar ruido en producción cuando Sentry está activo (los errores van allá).
 *   2. Loggear normalmente en localhost (debug).
 *   3. Reportar a Sentry sin necesidad de cambiar cada call-site.
 *
 * Uso:
 *   window.NiuroLog.warn('msg', { extra: 'context' });
 *   window.NiuroLog.error(err);
 *   window.NiuroLog.info('msg'); // solo en dev
 *
 * Carga: debe ir ANTES de los JSX en index.html (después de Sentry, antes de los
 * otros JS modules) para que esté disponible cuando los handlers lo usen.
 */
(function () {
  'use strict';

  const isDev = (function () {
    if (typeof location === 'undefined') return false;
    const h = location.hostname;
    return h === 'localhost' || h === '127.0.0.1' || h.endsWith('.local');
  })();

  function captureToSentry(level, msg, context) {
    if (typeof window === 'undefined' || !window.Sentry || !window.__SENTRY_DSN__) return;
    try {
      if (msg instanceof Error) {
        window.Sentry.captureException(msg, { level, extra: context });
      } else {
        window.Sentry.captureMessage(String(msg), { level, extra: context });
      }
    } catch (_) {} // si Sentry falla, no rompemos el flujo
  }

  function fmt(args) {
    return args
      .map((a) => (a instanceof Error ? a.stack || a.message : typeof a === 'object' ? JSON.stringify(a) : String(a)))
      .join(' ');
  }

  window.NiuroLog = {
    /**
     * Errores reales: bugs, network failures, parsing falla.
     * Siempre van a Sentry (si está activo); en dev también a console.
     */
    error: function (msg, context) {
      if (isDev) console.error(msg, context || '');
      captureToSentry('error', msg, context);
    },
    /**
     * Warnings: degradación graciosa (fallback activado, cache miss, retry).
     * Van a Sentry como 'warning' si está activo; en dev también a console.
     */
    warn: function (msg, context) {
      if (isDev) console.warn(msg, context || '');
      captureToSentry('warning', msg, context);
    },
    /**
     * Info: trace logs útiles en dev. Nunca van a Sentry (sería spam).
     */
    info: function () {
      if (isDev) console.info.apply(console, arguments);
    },
    /**
     * Debug log estricto: solo en dev. No va a Sentry. Equivalente a console.log
     * pero silenciable en prod.
     */
    debug: function () {
      if (isDev) console.log.apply(console, arguments);
    },
  };
})();
