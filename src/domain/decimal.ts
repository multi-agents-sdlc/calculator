/**
 * Aritmética decimal exata.
 *
 * Os operandos chegam como texto introduzido pelo utilizador e são convertidos
 * num valor decimal representado por um inteiro (`unscaled`) e uma escala
 * (`scale`), de modo que:
 *
 *   valor = unscaled / 10^scale
 *
 * Esta representação evita os artefactos de vírgula flutuante binária
 * (ex.: `0.1 + 0.2 === 0.30000000000000004`) e mantém a soma, a subtração e a
 * multiplicação exatas. A divisão é arredondada (meio para cima) à precisão
 * decimal definida pelo produto, ver {@link MAX_RESULT_DECIMAL_PLACES}.
 */

export interface Decimal {
  /** Valor sem o separador decimal, já com o sinal. */
  readonly unscaled: bigint;
  /** Número de casas decimais. Nunca negativo. */
  readonly scale: number;
}

/**
 * Precisão decimal do produto para resultados de divisão com dízima
 * (ex.: 1 ÷ 3 → 0.3333333333). Faz parte do contrato público da calculadora.
 */
export const MAX_RESULT_DECIMAL_PLACES = 10;

const TEN = 10n;

export const ZERO: Decimal = { unscaled: 0n, scale: 0 };

export class DivisionByZeroError extends Error {
  constructor() {
    super("Divisão por zero");
    this.name = "DivisionByZeroError";
  }
}

function pow10(exponent: number): bigint {
  if (!Number.isInteger(exponent) || exponent < 0) {
    throw new RangeError(`Expoente inválido: ${exponent}`);
  }
  return TEN ** BigInt(exponent);
}

/**
 * Cria um decimal normalizado, removendo zeros à direita que não acrescentam
 * precisão (4.0 passa a ser 4, 0.50 passa a ser 0.5).
 */
export function decimalFromParts(unscaled: bigint, scale: number): Decimal {
  if (!Number.isInteger(scale) || scale < 0) {
    throw new RangeError(`Escala inválida: ${scale}`);
  }

  let nextUnscaled = unscaled;
  let nextScale = scale;

  while (nextScale > 0 && nextUnscaled % TEN === 0n) {
    nextUnscaled /= TEN;
    nextScale -= 1;
  }

  if (nextUnscaled === 0n) {
    return ZERO;
  }

  return { unscaled: nextUnscaled, scale: nextScale };
}

function align(a: Decimal, b: Decimal): { a: bigint; b: bigint; scale: number } {
  const scale = Math.max(a.scale, b.scale);
  return {
    a: a.unscaled * pow10(scale - a.scale),
    b: b.unscaled * pow10(scale - b.scale),
    scale,
  };
}

export function addDecimals(a: Decimal, b: Decimal): Decimal {
  const aligned = align(a, b);
  return decimalFromParts(aligned.a + aligned.b, aligned.scale);
}

export function subtractDecimals(a: Decimal, b: Decimal): Decimal {
  const aligned = align(a, b);
  return decimalFromParts(aligned.a - aligned.b, aligned.scale);
}

export function multiplyDecimals(a: Decimal, b: Decimal): Decimal {
  return decimalFromParts(a.unscaled * b.unscaled, a.scale + b.scale);
}

/** Divisão inteira com arredondamento meio-para-cima; `denominator` é > 0. */
function divideWithRoundingHalfUp(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n;
  const absolute = negative ? -numerator : numerator;

  let quotient = absolute / denominator;
  const remainder = absolute % denominator;

  if (remainder * 2n >= denominator) {
    quotient += 1n;
  }

  return negative ? -quotient : quotient;
}

/**
 * Divide `a` por `b` arredondando a {@link MAX_RESULT_DECIMAL_PLACES} casas
 * (ou `decimalPlaces`, quando indicado).
 *
 * @throws {DivisionByZeroError} quando o divisor é zero.
 */
export function divideDecimals(
  a: Decimal,
  b: Decimal,
  decimalPlaces: number = MAX_RESULT_DECIMAL_PLACES,
): Decimal {
  if (b.unscaled === 0n) {
    throw new DivisionByZeroError();
  }

  if (!Number.isInteger(decimalPlaces) || decimalPlaces < 0) {
    throw new RangeError(`Precisão decimal inválida: ${decimalPlaces}`);
  }

  // a / b = (ua / 10^sa) / (ub / 10^sb) = (ua * 10^sb) / (ub * 10^sa)
  let numerator = a.unscaled * pow10(b.scale) * pow10(decimalPlaces);
  let denominator = b.unscaled * pow10(a.scale);

  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }

  return decimalFromParts(divideWithRoundingHalfUp(numerator, denominator), decimalPlaces);
}

/**
 * Converte o decimal em texto canónico, sem casas decimais supérfluas
 * (4.0 → "4") e com ponto como separador decimal.
 */
export function formatDecimal(decimal: Decimal): string {
  const negative = decimal.unscaled < 0n;
  const digits = (negative ? -decimal.unscaled : decimal.unscaled).toString();

  if (decimal.scale === 0) {
    return negative ? `-${digits}` : digits;
  }

  const padded = digits.padStart(decimal.scale + 1, "0");
  const integerPart = padded.slice(0, padded.length - decimal.scale);
  const fractionPart = padded.slice(padded.length - decimal.scale).replace(/0+$/, "");
  const body = fractionPart.length > 0 ? `${integerPart}.${fractionPart}` : integerPart;

  return negative ? `-${body}` : body;
}

/** Igualdade estrutural entre decimais normalizados. */
export function equalsDecimal(a: Decimal, b: Decimal): boolean {
  return a.unscaled === b.unscaled && a.scale === b.scale;
}
