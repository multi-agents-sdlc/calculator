/**
 * Formatação dos resultados para output de consola.
 *
 * Regras:
 * - separador decimal é sempre `.` (independente do locale do sistema);
 * - resultados inteiros são apresentados sem casas decimais (`5`, não `5.0`);
 * - resultados fracionários preservam as casas decimais (`3.75`), pelo que não
 *   existe arredondamento silencioso para inteiro;
 * - artefactos de vírgula flutuante binária são normalizados (`0.1 + 0.2` → `0.3`).
 */

/** Dígitos significativos mantidos ao normalizar artefactos de vírgula flutuante. */
const SIGNIFICANT_DIGITS = 12;

/**
 * @param {number} value
 * @returns {string}
 * @throws {RangeError} se o valor não for um número finito
 */
export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new RangeError('apenas números finitos podem ser formatados');
  }

  if (Number.isInteger(value)) {
    return String(value);
  }

  const normalized = Number.parseFloat(value.toPrecision(SIGNIFICANT_DIGITS));
  return String(normalized);
}
