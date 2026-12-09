/**
 * Formata um resultado numérico para apresentação na consola.
 *
 * Elimina ruído de vírgula flutuante (0.1 + 0.2 -> "0.3") sem perder a
 * precisão de inteiros grandes, que são apresentados tal como calculados.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (!Number.isFinite(value)) {
    return String(value);
  }
  if (Number.isInteger(value)) {
    return String(value);
  }
  return String(Number(value.toPrecision(12)));
}
