/**
 * Aritmética decimal exata.
 *
 * Um `Decimal` é representado por um coeficiente inteiro (`bigint`) e uma
 * escala (número de casas decimais), onde `valor = coefficient * 10^-scale`.
 * Como toda a aritmética é feita sobre inteiros, não existem artefactos de
 * vírgula flutuante: `0.1 + 0.2` é calculado como `(1 + 2) / 10 = 0.3`,
 * e não como `0.30000000000000004`.
 */
export interface Decimal {
  /** Numerador já escalado: `valor = coefficient * 10^-scale`. */
  readonly coefficient: bigint;
  /** Quantidade de casas decimais (nunca negativa). */
  readonly scale: number;
}

/**
 * Limites de robustez para entrada externa: evitam que valores como `1e999999`
 * provoquem alocações desnecessárias ao construir potências de dez.
 */
const MAX_SCALE = 1000;
const MAX_EXPONENT = 1000;

/** Zero canónico: coeficiente 0 e escala 0 (apresentado como `"0"`). */
export const ZERO: Decimal = { coefficient: 0n, scale: 0 };

const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/** Motivo pelo qual um texto não representa um decimal válido. */
export type DecimalParseFailure = 'empty' | 'format';

export type DecimalParseAttempt =
  | { readonly ok: true; readonly value: Decimal }
  | { readonly ok: false; readonly reason: DecimalParseFailure };

/**
 * Cria um decimal normalizado (sem zeros decimais supérfluos).
 *
 * @throws RangeError se a escala for negativa ou não finita.
 */
export function createDecimal(coefficient: bigint, scale: number): Decimal {
  if (!Number.isInteger(scale) || scale < 0 || scale > MAX_SCALE) {
    throw new RangeError(`Escala decimal inválida: ${scale}.`);
  }

  return normalizeDecimal({ coefficient, scale });
}

/**
 * Converte texto em decimal sem lançar excepções.
 *
 * Distingue ausência (`'empty'`) de formato inválido (`'format'`) para que a
 * camada de validação possa apresentar a mensagem adequada por operando.
 */
export function tryParseDecimal(raw: string): DecimalParseAttempt {
  const value = typeof raw === 'string' ? raw.trim() : '';
  if (value.length === 0) {
    return { ok: false, reason: 'empty' };
  }

  if (!DECIMAL_PATTERN.test(value)) {
    return { ok: false, reason: 'format' };
  }

  const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(value);
  if (!match) {
    return { ok: false, reason: 'format' };
  }

  const signPart = match[1] ?? '';
  const integerDigits = match[2] ?? '';
  const fractionDigits = match[3] ?? '';
  const exponentPart = match[4];

  const sign = signPart === '-' ? -1n : 1n;
  const digits = `${integerDigits}${fractionDigits}`;
  const exponent = exponentPart === undefined ? 0 : Number(exponentPart);

  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > MAX_EXPONENT) {
    return { ok: false, reason: 'format' };
  }

  let coefficient = sign * BigInt(digits === '' ? '0' : digits);
  let scale = fractionDigits.length - exponent;

  if (scale < 0) {
    coefficient *= pow10(-scale);
    scale = 0;
  }

  if (scale > MAX_SCALE) {
    return { ok: false, reason: 'format' };
  }

  return { ok: true, value: createDecimal(coefficient, scale) };
}

/** Remove zeros decimais supérfluos mantendo o mesmo valor. */
export function normalizeDecimal(decimal: Decimal): Decimal {
  let { coefficient, scale } = decimal;

  while (scale > 0 && coefficient % 10n === 0n) {
    coefficient /= 10n;
    scale -= 1;
  }

  return coefficient === 0n ? ZERO : { coefficient, scale };
}

/** `true` se o decimal representa o valor zero. */
export function isZero(decimal: Decimal): boolean {
  return decimal.coefficient === 0n;
}

/** Inverte o sinal do decimal. */
export function negateDecimal(decimal: Decimal): Decimal {
  return normalizeDecimal({ coefficient: -decimal.coefficient, scale: decimal.scale });
}

/** Soma dois decimais de forma exata. */
export function addDecimals(first: Decimal, second: Decimal): Decimal {
  const { left, right, scale } = align(first, second);
  return createDecimal(left + right, scale);
}

/**
 * Subtrai `second` a `first` de forma exata.
 *
 * Suporta operandos positivos, negativos e zero, bem como resultados
 * negativos (`3 - 10 = -7`) e resultados nulos (`4 - 4 = 0`).
 */
export function subtractDecimals(first: Decimal, second: Decimal): Decimal {
  const { left, right, scale } = align(first, second);
  return createDecimal(left - right, scale);
}

/**
 * Apresenta o decimal sem casas decimais supérfluas.
 *
 * `{ coefficient: 5n, scale: 0 }` → `"5"`, `{ coefficient: 20n, scale: 1 }` → `"2"`,
 * `{ coefficient: -1n, scale: 1 }` → `"-0.1"`. O zero nunca é apresentado com
 * sinal negativo.
 */
export function formatDecimal(decimal: Decimal): string {
  const { coefficient, scale } = normalizeDecimal(decimal);
  const negative = coefficient < 0n;
  const digits = (negative ? -coefficient : coefficient).toString().padStart(scale + 1, '0');

  const integerPart = digits.slice(0, digits.length - scale);
  const fractionPart = scale === 0 ? '' : digits.slice(digits.length - scale).replace(/0+$/, '');
  const magnitude = fractionPart.length === 0 ? integerPart : `${integerPart}.${fractionPart}`;

  const isDisplayedZero = magnitude === '0';
  return negative && !isDisplayedZero ? `-${magnitude}` : magnitude;
}

function align(first: Decimal, second: Decimal): { left: bigint; right: bigint; scale: number } {
  const scale = Math.max(first.scale, second.scale);

  return {
    left: first.coefficient * pow10(scale - first.scale),
    right: second.coefficient * pow10(scale - second.scale),
    scale,
  };
}

function pow10(exponent: number): bigint {
  return 10n ** BigInt(exponent);
}
