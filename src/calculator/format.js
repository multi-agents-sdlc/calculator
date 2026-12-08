/**
 * Formatação de resultados numéricos.
 *
 * O mesmo formatador é usado na saída normal do cálculo e na listagem do
 * histórico, garantindo que o formato do resultado é idêntico nos dois
 * contextos (inteiros sem casas decimais, decimais com casas quando aplicável).
 */

const SIGNIFICANT_DIGITS = 12;

/**
 * Converte um resultado numérico na representação textual apresentada ao
 * utilizador.
 *
 * @param {number} value resultado numérico finito
 * @returns {string} representação textual estável do resultado
 */
export function formatResult(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError('Só é possível formatar resultados numéricos finitos.');
  }

  const normalized = Number.parseFloat(value.toPrecision(SIGNIFICANT_DIGITS));

  if (Object.is(normalized, -0)) {
    return '0';
  }

  return String(normalized);
}
