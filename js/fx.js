/* Tipo de cambio fijo + helpers de moneda.
 * Editable desde Ajustes (KV key `settings:fx_overrides`).
 * window.NiuroFX = { toUSD, formatUSD, formatCurrency, rates }
 */
(function () {
  // Defaults referenciales (mayo 2025). Editable desde Ajustes.
  // Mantén estos valores ALTOS-LADO-CONSERVADOR (sub-estima pipeline, mejor que sobre-estima).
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

  let activeRates = { ...DEFAULT_RATES };

  function setRates(overrides) {
    if (!overrides || typeof overrides !== 'object') return;
    activeRates = { ...DEFAULT_RATES, ...overrides };
  }

  function rateOf(currency) {
    const c = String(currency || 'USD').toUpperCase();
    return activeRates[c] || 1;
  }

  function toUSD(amount, currency) {
    const n = Number(amount) || 0;
    return n * rateOf(currency);
  }

  function formatUSD(amount) {
    const n = Number(amount) || 0;
    const abs = Math.abs(n);
    if (abs >= 1_000_000) return `$${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    if (abs >= 1_000) return `$${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
    if (abs >= 100) return `$${n.toFixed(0)}`;
    return `$${n.toFixed(2)}`;
  }

  function formatCurrency(amount, currency) {
    const n = Number(amount) || 0;
    const c = String(currency || 'USD').toUpperCase();
    if (c === 'CLP' || c === 'COP' || c === 'ARS') {
      // Sin decimales para monedas grandes
      return `$${n.toLocaleString('es-CL', { maximumFractionDigits: 0 })} ${c}`;
    }
    return `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })} ${c}`;
  }

  /**
   * Calcula el valor "pipeline USD" de una propuesta.
   * Staff Aug: monthlyMin × 12 (anualizado conservador)
   * Sprint: total (precio cerrado)
   * Devuelve 0 si no hay pricing válido.
   */
  function proposalToUSD(proposal) {
    if (!proposal || !proposal.pricing) return 0;
    const { pricing, mode } = proposal;
    const currency = pricing.currency || 'USD';
    if (mode === 'sprint') {
      return toUSD(pricing.total || 0, currency);
    }
    // staff-aug
    const monthly = pricing.monthlyMin || 0;
    return toUSD(monthly * 12, currency);
  }

  window.NiuroFX = {
    get rates() {
      return { ...activeRates };
    },
    setRates,
    toUSD,
    formatUSD,
    formatCurrency,
    proposalToUSD,
    DEFAULT_RATES,
  };
})();
