/**
 * Normalização decimal do núcleo de cálculo.
 *
 * A aritmética IEEE-754 introduz artefactos binários (`0.1 + 0.2` devolve
 * `0.30000000000000004`). Todas as operações do núcleo devolvem o resultado
 * através de `normalizeDecimal`, para que a interface apresente sempre o valor
 * decimal correto e sem casas supérfluas.
 */

/** Casas decimais usadas por omissão na normalização e apresentação de resultados. */
export const DEFAULT_DECIMAL_PRECISION = 10;

/**
 * Dígitos significativos usados para eliminar ruído binário.
 *
 * Um `number` IEEE-754 transporta ~15 a 17 dígitos significativos; `toPrecision(15)`
 * remove o ruído (últimos bits) sem descartar informação decimal legítima.
 */
const SIGNIFICANT_DIGITS = 15;

/** Máximo aceite por `Number.prototype.toFixed`, usado no fallback de formatação. */
const MAX_FIXED_DIGITS = 100;

/**
 * Normaliza um resultado numérico: remove artefactos de vírgula flutuante e
 * arredonda à precisão decimal definida pelo produto.
 *
 * @param value resultado bruto da operação IEEE-754
 * @param precision número de casas decimais a preservar (>= 0)
 */
export function normalizeDecimal(
  value: number,
  precision: number = DEFAULT_DECIMAL_PRECISION,
): number {
  if (!Number.isFinite(value)) {
    return value;
  }

  const digits = toPrecisionDigits(precision);
  const sanitized = Number.parseFloat(value.toPrecision(SIGNIFICANT_DIGITS));

  if (!Number.isFinite(sanitized)) {
    return sanitized;
  }

  const factor = 10 ** digits;
  const scaled = sanitized * factor;

  // Valores muito grandes não podem ser escalados sem perder precisão:
  // o ruído binário já foi removido por `toPrecision`.
  if (!Number.isFinite(scaled)) {
    return sanitized;
  }

  const rounded = Math.round(scaled) / factor;

  // `Object.is` distingue `-0` de `0`; qualquer zero é apresentado como `0`.
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Apresenta um resultado numérico de forma consistente: sem artefactos de
 * vírgula flutuante, sem casas decimais supérfluas (`4` e não `4.0`) e sem
 * `-0`.
 *
 * @example
 * formatDecimal(6); // "6"
 * formatDecimal(0.1 + 0.2); // "0.3"
 * formatDecimal(1 / 3); // "0.3333333333"
 */
export function formatDecimal(
  value: number,
  precision: number = DEFAULT_DECIMAL_PRECISION,
): string {
  if (!Number.isFinite(value)) {
    return String(value);
  }

  const digits = toPrecisionDigits(precision);
  const normalized = normalizeDecimal(value, digits);
  const fixed = normalized.toFixed(digits).replace(/0+$/, "").replace(/\.$/, "");

  return fixed === "-0" || fixed === "" ? "0" : fixed;
}

/** Garante que a precisão é um inteiro finito dentro dos limites do runtime. */
function toPrecisionDigits(precision: number): number {
  if (!Number.isFinite(precision)) {
    return DEFAULT_DECIMAL_PRECISION;
  }

  return Math.min(Math.max(Math.trunc(precision), 0), MAX_FIXED_DIGITS);
}
