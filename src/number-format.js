const MAX_SIGNIFICANT_DIGITS = 12;

/**
 * Formata um resultado numérico de forma estável e legível.
 *
 * É a única fonte de verdade da representação numérica da CLI: a resposta
 * imediata da sessão e a listagem do histórico usam exactamente este texto,
 * pelo que a representação é sempre idêntica (sem arredondamentos adicionais
 * nem notação diferente).
 */
export function formatNumber(value) {
  if (typeof value !== 'number') return String(value ?? '');
  if (Number.isNaN(value)) return 'NaN';
  if (!Number.isFinite(value)) return value > 0 ? 'Infinity' : '-Infinity';
  if (Object.is(value, -0)) return '0';
  if (Number.isInteger(value)) return String(value);

  const rounded = Number.parseFloat(value.toPrecision(MAX_SIGNIFICANT_DIGITS));
  return String(Object.is(rounded, -0) ? 0 : rounded);
}
