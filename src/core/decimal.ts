/**
 * Estratégia de precisão decimal do produto.
 *
 * O núcleo de cálculo NÃO faz aritmética em vírgula flutuante binária. Cada
 * número é convertido num decimal exacto (`DecimalValue` = `units / 10^scale`)
 * e as operações correm sobre `bigint`, o que elimina artefactos como
 * `0.1 + 0.2 = 0.30000000000000004`.
 *
 * Decisões do contrato:
 * - Precisão decimal máxima do resultado: `DECIMAL_PRECISION` (10 casas).
 * - Arredondamento: meio-para-cima sobre o valor absoluto (*half away from
 *   zero*), aplicado uma única vez, no fim de cada normalização.
 * - Separador decimal na entrada: `.` ou `,` (nunca os dois no mesmo número).
 * - Separador decimal na saída: sempre `.`, sem casas decimais supérfluas
 *   (`4.0` → `4`).
 * - Notação científica na entrada: rejeitada (`1e5` → operando inválido).
 * - Magnitude máxima (parte inteira) de operandos e resultados: 1e12.
 */

/** Precisão decimal máxima (casas decimais) do resultado. */
export const DECIMAL_PRECISION = 10;

/** Magnitude máxima permitida para a parte inteira de operandos e resultados. */
export const MAX_MAGNITUDE = 1_000_000_000_000; // 1e12

const MAX_MAGNITUDE_UNITS = 1_000_000_000_000n;

/**
 * Decimal exacto: `units / 10^scale`.
 * Invariante: `scale >= 0` e, após `normalizeDecimal`, sem zeros à direita.
 */
export interface DecimalValue {
  readonly units: bigint;
  readonly scale: number;
}

/** Motivo de rejeição de um operando textual. */
export type DecimalParseFailureReason = 'empty' | 'not-a-number' | 'out-of-range';

export type DecimalParseResult =
  | { readonly ok: true; readonly value: DecimalValue }
  | { readonly ok: false; readonly reason: DecimalParseFailureReason };

/** Apenas dígitos, com separador decimal opcional (`.` ou `,`) e sinal. */
const DECIMAL_INPUT_PATTERN = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;

function pow10(exponent: number): bigint {
  return 10n ** BigInt(exponent);
}

function absBigInt(value: bigint): bigint {
  return value < 0n ? -value : value;
}

/** `true` se o decimal é numericamente zero (`0`, `0.00`, `-0`). */
export function isDecimalZero(value: DecimalValue): boolean {
  return value.units === 0n;
}

/** `true` se a parte inteira excede `MAX_MAGNITUDE`. */
export function isDecimalOutOfRange(value: DecimalValue): boolean {
  return absBigInt(value.units) / pow10(value.scale) > MAX_MAGNITUDE_UNITS;
}

/** Remove zeros à direita (`4.0` → `4`) sem alterar o valor. */
export function normalizeDecimal(value: DecimalValue): DecimalValue {
  let units = value.units;
  let scale = value.scale;
  while (scale > 0 && units % 10n === 0n) {
    units /= 10n;
    scale -= 1;
  }
  return units === 0n ? { units: 0n, scale: 0 } : { units, scale };
}

/**
 * Arredonda para no máximo `precision` casas decimais, meio-para-cima sobre o
 * valor absoluto (ties away from zero): `2.5` → `3`, `-2.5` → `-3`.
 */
export function roundDecimal(value: DecimalValue, precision = DECIMAL_PRECISION): DecimalValue {
  if (value.scale <= precision) return normalizeDecimal(value);

  const factor = pow10(value.scale - precision);
  const absolute = absBigInt(value.units);
  let quotient = absolute / factor;
  const remainder = absolute % factor;
  if (remainder * 2n >= factor) quotient += 1n;

  return normalizeDecimal({ units: value.units < 0n ? -quotient : quotient, scale: precision });
}

/**
 * Converte texto em decimal exacto.
 * Aceita `12`, `-3`, `4.5`, `4,5`, `+0.10`; rejeita `""`, `abc`, `1.2.3`, `1e5`.
 */
export function parseDecimal(raw: string): DecimalParseResult {
  const text = raw.trim();
  if (text === '') return { ok: false, reason: 'empty' };
  if (!DECIMAL_INPUT_PATTERN.test(text)) return { ok: false, reason: 'not-a-number' };

  const negative = text.startsWith('-');
  const unsigned = text.replace(/^[+-]/, '');
  const [integerPart = '', fractionPart = ''] = unsigned.split(/[.,]/);
  const digits = `${integerPart}${fractionPart}`;
  const unitsAbs = BigInt(digits === '' ? '0' : digits);

  const value = normalizeDecimal(
    roundDecimal({ units: negative ? -unitsAbs : unitsAbs, scale: fractionPart.length }),
  );

  if (isDecimalOutOfRange(value)) return { ok: false, reason: 'out-of-range' };
  return { ok: true, value };
}

function alignScales(
  a: DecimalValue,
  b: DecimalValue,
): { readonly aUnits: bigint; readonly bUnits: bigint; readonly scale: number } {
  const scale = Math.max(a.scale, b.scale);
  return {
    aUnits: a.units * pow10(scale - a.scale),
    bUnits: b.units * pow10(scale - b.scale),
    scale,
  };
}

/** Adição exacta (sem perda: os operandos já estão dentro da precisão). */
export function addDecimals(a: DecimalValue, b: DecimalValue): DecimalValue {
  const { aUnits, bUnits, scale } = alignScales(a, b);
  return normalizeDecimal({ units: aUnits + bUnits, scale });
}

/** Subtração exacta. */
export function subtractDecimals(a: DecimalValue, b: DecimalValue): DecimalValue {
  const { aUnits, bUnits, scale } = alignScales(a, b);
  return normalizeDecimal({ units: aUnits - bUnits, scale });
}

/** Multiplicação exacta, arredondada à precisão do contrato. */
export function multiplyDecimals(
  a: DecimalValue,
  b: DecimalValue,
  precision = DECIMAL_PRECISION,
): DecimalValue {
  return roundDecimal({ units: a.units * b.units, scale: a.scale + b.scale }, precision);
}

/**
 * Divisão com normalização para `precision` casas decimais.
 * O quociente é calculado em inteiros (sem vírgula flutuante) e arredondado
 * meio-para-cima sobre o valor absoluto. Não trata divisor zero: essa validação
 * pertence ao contrato (`calculate`), para que o erro tenha um único ponto.
 */
export function divideDecimals(
  a: DecimalValue,
  b: DecimalValue,
  precision = DECIMAL_PRECISION,
): DecimalValue {
  const absoluteB = absBigInt(b.units);
  if (absoluteB === 0n) {
    throw new RangeError('divideDecimals requer divisor diferente de zero.');
  }

  const absoluteA = absBigInt(a.units);
  const numerator = absoluteA * pow10(b.scale + precision);
  const denominator = absoluteB * pow10(a.scale);

  let quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder * 2n >= denominator) quotient += 1n;

  const negative = a.units < 0n !== b.units < 0n;
  return normalizeDecimal({ units: negative ? -quotient : quotient, scale: precision });
}

/**
 * Formata o decimal para apresentação: separador `.`, sem sinal em zero e sem
 * casas decimais supérfluas (`4` em vez de `4.0`).
 */
export function decimalToString(value: DecimalValue): string {
  const negative = value.units < 0n;
  const digits = absBigInt(value.units).toString();
  const sign = negative ? '-' : '';

  if (value.scale === 0) return `${sign}${digits}`;

  const padded = digits.padStart(value.scale + 1, '0');
  const integerPart = padded.slice(0, padded.length - value.scale);
  const fractionPart = padded.slice(padded.length - value.scale).replace(/0+$/, '');

  return fractionPart === '' ? `${sign}${integerPart}` : `${sign}${integerPart}.${fractionPart}`;
}

/**
 * Conveniência numérica para consumidores que precisam de `number`.
 * Perde exactidão fora do intervalo seguro de `double`; a representação
 * canónica do resultado é sempre `decimalToString`.
 */
export function decimalToNumber(value: DecimalValue): number {
  return Number(decimalToString(value));
}
