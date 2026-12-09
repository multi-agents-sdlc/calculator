/**
 * Numero maximo de digitos significativos usados na normalizacao do
 * resultado. Elimina o "ruido" do ponto flutuante (ex.: 0.1 + 0.2) sem
 * arredondar resultados representaveis como 3.75 para um inteiro.
 */
const MAX_SIGNIFICANT_DIGITS = 15;

/**
 * Formata um resultado numerico de forma consistente e independente do
 * locale: separador decimal sempre `.`, sem zeros a direita e sem
 * arredondamento silencioso para inteiro.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError('formatNumber só aceita números finitos.');
  }

  const normalized = Object.is(value, -0) ? 0 : value;
  const trimmed = Number.parseFloat(normalized.toPrecision(MAX_SIGNIFICANT_DIGITS));

  return String(trimmed);
}
