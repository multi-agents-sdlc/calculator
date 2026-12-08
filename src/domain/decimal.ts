/**
 * Aritmética decimal exata.
 *
 * O valor é representado como `coefficient × 10⁻ˢᶜᵃˡᵉ` com `coefficient` em
 * `bigint`, o que evita os erros de representação binária de `number`
 * (ex.: `0.1 * 0.2 === 0.020000000000000004`).
 */

import { DivisionByZeroError, InvalidOperandError } from './errors.js';

export interface Decimal {
  readonly coefficient: bigint;
  readonly scale: number;
}

export type DecimalInput = string | number;

/** Aceita `1`, `-1`, `1.5`, `1,5`, `,5`, `+0.25`. */
const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;

/** Precisão máxima usada quando a divisão não é exata (arredondamento às metades para cima). */
export const MAX_DIVISION_SCALE = 20;

export function normalize(value: Decimal): Decimal {
  let { coefficient, scale } = value;

  if (coefficient === 0n) {
    return { coefficient: 0n, scale: 0 };
  }

  while (scale > 0 && coefficient % 10n === 0n) {
    coefficient /= 10n;
    scale -= 1;
  }

  return { coefficient, scale };
}

/** Interpreta um operando textual; lança `InvalidOperandError` se for inválido. */
export function parseDecimal(input: DecimalInput): Decimal {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) {
      throw new InvalidOperandError(String(input), 'o valor não é um número finito');
    }
    return parseDecimalText(input.toString(), String(input));
  }

  if (typeof input !== 'string') {
    throw new InvalidOperandError(String(input), 'o tipo do operando não é suportado');
  }

  return parseDecimalText(input, input);
}

function parseDecimalText(raw: string, original: string): Decimal {
  const text = raw.trim();

  if (text === '') {
    throw new InvalidOperandError(original, 'o operando está vazio');
  }

  if (!DECIMAL_PATTERN.test(text)) {
    throw new InvalidOperandError(original, 'o formato numérico é inválido');
  }

  const negative = text.startsWith('-');
  const unsigned = text.replace(/^[+-]/, '');
  const [wholePart = '', fractionPart = ''] = unsigned.split(/[.,]/);
  const digits = `${wholePart === '' ? '0' : wholePart}${fractionPart}`;
  const coefficient = BigInt(digits);

  return normalize({
    coefficient: negative ? -coefficient : coefficient,
    scale: fractionPart.length,
  });
}

/** Representação canónica: sem zeros à direita supérfluos e sem `-0`. */
export function formatDecimal(value: Decimal): string {
  const { coefficient, scale } = normalize(value);
  const negative = coefficient < 0n;
  const digits = (negative ? -coefficient : coefficient)
    .toString()
    .padStart(scale + 1, '0');

  const whole = scale === 0 ? digits : digits.slice(0, digits.length - scale);
  const fraction = scale === 0 ? '' : digits.slice(digits.length - scale);

  return `${negative ? '-' : ''}${whole}${fraction === '' ? '' : `.${fraction}`}`;
}

export function isIntegerDecimal(value: Decimal): boolean {
  return normalize(value).scale === 0;
}

function rescale(value: Decimal, scale: number): bigint {
  return value.coefficient * 10n ** BigInt(scale - value.scale);
}

export function negateDecimal(value: Decimal): Decimal {
  return { coefficient: -value.coefficient, scale: value.scale };
}

export function addDecimals(left: Decimal, right: Decimal): Decimal {
  const scale = Math.max(left.scale, right.scale);

  return normalize({
    coefficient: rescale(left, scale) + rescale(right, scale),
    scale,
  });
}

export function subtractDecimals(left: Decimal, right: Decimal): Decimal {
  return addDecimals(left, negateDecimal(right));
}

export function multiplyDecimals(left: Decimal, right: Decimal): Decimal {
  return normalize({
    coefficient: left.coefficient * right.coefficient,
    scale: left.scale + right.scale,
  });
}

export function divideDecimals(
  dividend: Decimal,
  divisor: Decimal,
  maxScale: number = MAX_DIVISION_SCALE,
): Decimal {
  if (divisor.coefficient === 0n) {
    throw new DivisionByZeroError();
  }

  let numerator = dividend.coefficient * 10n ** BigInt(divisor.scale);
  const denominator = divisor.coefficient * 10n ** BigInt(dividend.scale);
  let scale = 0;

  while (numerator % denominator !== 0n && scale < maxScale) {
    numerator *= 10n;
    scale += 1;
  }

  let coefficient = numerator / denominator;
  const remainder = numerator % denominator;

  if (remainder !== 0n) {
    const absoluteRemainder = remainder < 0n ? -remainder : remainder;
    const absoluteDenominator = denominator < 0n ? -denominator : denominator;

    if (absoluteRemainder * 2n >= absoluteDenominator) {
      const sameSign = numerator < 0n === denominator < 0n;
      coefficient += sameSign ? 1n : -1n;
    }
  }

  return normalize({ coefficient, scale });
}
