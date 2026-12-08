/**
 * Núcleo de precisão decimal.
 *
 * Um valor é representado por um inteiro (`coefficient`, com sinal) escalado
 * por uma potência de 10 (`scale`), isto é: `coefficient / 10^scale`.
 * Toda a aritmética é feita em `bigint`, pelo que os resultados são exatos e
 * isentos dos artefactos de vírgula flutuante (0.1 + 0.2 = "0.3" e não
 * "0.30000000000000004").
 */

/**
 * Precisão decimal do produto: número de casas decimais a que os resultados
 * com dízima são arredondados (contrato partilhado com o núcleo de precisão).
 */
export const DECIMAL_PRECISION = 10;

/** Limite defensivo para o comprimento de um operando textual. */
export const MAX_OPERAND_LENGTH = 64;

export interface Decimal {
  /** Inteiro com sinal: `coefficient / 10^scale`. */
  readonly coefficient: bigint;
  /** Casas decimais (>= 0). */
  readonly scale: number;
}

export const DECIMAL_ZERO: Decimal = { coefficient: 0n, scale: 0 };

/**
 * Inteiros, decimais com ponto ou vírgula, com sinal opcional.
 * Aceita apenas um separador decimal por operando.
 */
const OPERAND_PATTERN = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;

export function powerOfTen(exponent: number): bigint {
  return 10n ** BigInt(exponent);
}

export function absolute(value: bigint): bigint {
  return value < 0n ? -value : value;
}

/**
 * Remove zeros à direita da parte decimal sem alterar o valor.
 * Devolve sempre uma representação canónica (zero é `{ 0n, 0 }`).
 */
export function normalize(value: Decimal): Decimal {
  let coefficient = value.coefficient;
  let scale = value.scale;

  if (coefficient === 0n) return DECIMAL_ZERO;

  while (scale > 0 && coefficient % 10n === 0n) {
    coefficient /= 10n;
    scale -= 1;
  }

  return { coefficient, scale };
}

/**
 * Interpreta um operando textual.
 * Devolve `null` quando o texto está vazio ou não é um número válido —
 * a conversão em erro tipado é responsabilidade do caso de uso.
 */
export function parseDecimal(raw: string): Decimal | null {
  if (typeof raw !== 'string') return null;

  const trimmed = raw.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_OPERAND_LENGTH) return null;
  if (!OPERAND_PATTERN.test(trimmed)) return null;

  const negative = trimmed.startsWith('-');
  const unsigned = trimmed.replace(/^[+-]/, '').replace(',', '.');
  const [integerPart = '0', fractionPart = ''] = unsigned.split('.');
  const digits = `${integerPart}${fractionPart}`.replace(/^0+(?=\d)/, '');

  const magnitude = BigInt(digits);
  return normalize({
    coefficient: negative && magnitude !== 0n ? -magnitude : magnitude,
    scale: fractionPart.length,
  });
}

/**
 * Formata o valor para apresentação: sem casas decimais supérfluas
 * (4.0 → "4") e sem zeros à direita (4.500 → "4.5").
 */
export function formatDecimal(value: Decimal): string {
  const { coefficient, scale } = normalize(value);
  const negative = coefficient < 0n;
  const digits = absolute(coefficient).toString();

  if (scale === 0) {
    return negative ? `-${digits}` : digits;
  }

  const padded = digits.padStart(scale + 1, '0');
  const integerPart = padded.slice(0, padded.length - scale);
  const fractionPart = padded.slice(padded.length - scale);

  return `${negative ? '-' : ''}${integerPart}.${fractionPart}`;
}

/**
 * Arredonda para `targetScale` casas decimais com a regra "half away from zero"
 * (metade arredonda para longe do zero), aplicada de forma simétrica a
 * positivos e negativos.
 */
export function roundToScale(value: Decimal, targetScale: number): Decimal {
  if (!Number.isInteger(targetScale) || targetScale < 0) {
    throw new RangeError(`Precisão inválida: ${targetScale}`);
  }

  const normalized = normalize(value);

  if (normalized.scale <= targetScale) {
    return {
      coefficient: normalized.coefficient * powerOfTen(targetScale - normalized.scale),
      scale: targetScale,
    };
  }

  const divisor = powerOfTen(normalized.scale - targetScale);
  const negative = normalized.coefficient < 0n;
  const magnitude = absolute(normalized.coefficient);

  let quotient = magnitude / divisor;
  const remainder = magnitude % divisor;
  if (remainder * 2n >= divisor) quotient += 1n;

  return { coefficient: negative ? -quotient : quotient, scale: targetScale };
}

function alignToCommonScale(a: Decimal, b: Decimal): {
  readonly left: bigint;
  readonly right: bigint;
  readonly scale: number;
} {
  const scale = Math.max(a.scale, b.scale);
  return {
    left: a.coefficient * powerOfTen(scale - a.scale),
    right: b.coefficient * powerOfTen(scale - b.scale),
    scale,
  };
}

export function addDecimals(a: Decimal, b: Decimal): Decimal {
  const { left, right, scale } = alignToCommonScale(a, b);
  return normalize({ coefficient: left + right, scale });
}

export function subtractDecimals(a: Decimal, b: Decimal): Decimal {
  const { left, right, scale } = alignToCommonScale(a, b);
  return normalize({ coefficient: left - right, scale });
}

export function multiplyDecimals(a: Decimal, b: Decimal): Decimal {
  return normalize({
    coefficient: a.coefficient * b.coefficient,
    scale: a.scale + b.scale,
  });
}
