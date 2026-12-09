/**
 * Formatação numérica da consola.
 *
 * Regras:
 * - separador decimal é sempre `.` (consistente com o formato de entrada);
 * - inteiros aparecem sem casas decimais (`5`, `42`);
 * - resultados decimais preservam a parte fracionária (`3.75`) e nunca são
 *   arredondados para inteiro;
 * - artefactos de vírgula flutuante binária são atenuados (0.1 + 0.2 → 0.3).
 */

/** Dígitos significativos mantidos ao remover ruído binário. */
const SIGNIFICANT_DIGITS = 12;

/**
 * @param {number} value
 * @returns {string}
 * @throws {TypeError} se `value` não for um número finito
 */
export function formatNumber(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new TypeError(`Não é possível formatar o valor: ${String(value)}`);
  }

  if (value === 0 || Number.isInteger(value)) {
    return String(value === 0 ? 0 : value);
  }

  return String(Number.parseFloat(value.toPrecision(SIGNIFICANT_DIGITS)));
}
