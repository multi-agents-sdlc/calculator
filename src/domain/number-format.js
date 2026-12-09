/**
 * Formatação de números para apresentação na consola.
 *
 * Regras:
 * - separador decimal é sempre `.` (consistente em qualquer locale/host);
 * - ruído de vírgula flutuante é atenuado sem esconder casas decimais
 *   (7.5 / 2 -> "3.75", nunca "3");
 * - inteiros são apresentados sem sufixo (9 / 3 -> "3").
 */

/** Casas significativas preservadas antes de remover ruído binário. */
export const SIGNIFICANT_DIGITS = 12;

/** Separador decimal usado em toda a saída. */
export const DECIMAL_SEPARATOR = '.';

/**
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`formatNumber espera um número finito, recebeu: ${String(value)}`);
  }

  const normalised = Number(value.toPrecision(SIGNIFICANT_DIGITS));

  // Evita "-0", que confundiria a leitura do resultado.
  if (normalised === 0) {
    return '0';
  }

  return String(normalised);
}
