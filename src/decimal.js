import { CalculatorError, ERROR_CODES } from './errors.js';

/**
 * Representação decimal exata e utilitários de normalização/apresentação.
 *
 * O valor é guardado como `sign * digits / 10 ** scale`, com `digits` num
 * BigInt. Isto evita os artefactos de vírgula flutuante binária
 * (0.1 + 0.2 = 0.30000000000000004) sem introduzir dependências externas.
 */

/**
 * Número máximo de casas decimais mantidas num resultado. Resultados que não
 * podem ser representados exatamente (ex.: 1 / 3) são arredondados (half-up,
 * afastando-se de zero) a esta precisão, garantindo apresentação estável.
 */
export const MAX_DECIMAL_PLACES = 12;

/** Separador decimal usado por omissão na apresentação (pt-PT). */
export const DEFAULT_DECIMAL_SEPARATOR = ',';

/** Limite de segurança para escala/expoente aceites na validação de entrada. */
const MAX_SCALE = 1000;

const TEN = 10n;

/**
 * @typedef {Readonly<{ sign: -1 | 0 | 1, digits: bigint, scale: number }>} Decimal
 * `value = sign * digits / 10 ** scale`; `digits` nunca tem zeros à direita e
 * `sign === 0` se e só se o valor é zero.
 */

/**
 * @param {number} exponent Expoente não negativo.
 * @returns {bigint} 10 ** exponent
 */
function pow10(exponent) {
  let result = 1n;
  for (let index = 0; index < exponent; index += 1) {
    result *= TEN;
  }
  return result;
}

/**
 * @param {Decimal} decimal
 * @returns {bigint} Valor sem sinal e sem escala aplicados.
 */
function unscaled(decimal) {
  if (decimal.sign === 0) return 0n;
  return decimal.sign < 0 ? -decimal.digits : decimal.digits;
}

/**
 * @param {string} label
 * @param {unknown} value
 * @param {'EMPTY' | 'FORMAT' | 'TYPE' | 'NOT_FINITE' | 'MAGNITUDE'} reason
 * @returns {never}
 */
function throwInvalidOperand(label, value, reason) {
  const messages = {
    EMPTY: `${label} não pode estar vazio.`,
    FORMAT: `${label} não é um número válido.`,
    TYPE: `${label} tem de ser texto ou número.`,
    NOT_FINITE: `${label} tem de ser um número finito.`,
    MAGNITUDE: `${label} excede a ordem de grandeza suportada.`,
  };
  throw new CalculatorError(ERROR_CODES.INVALID_OPERAND, messages[reason], {
    operand: label,
    value: typeof value === 'string' ? value : String(value),
    reason,
  });
}

/**
 * Constrói um decimal normalizado a partir de dígitos sem escala.
 * Os zeros à direita são removidos, logo `250 @ scale 2` torna-se `2.5`.
 *
 * @param {bigint} digits Dígitos com sinal (parte inteira do valor real).
 * @param {number} scale Número de casas decimais (>= 0).
 * @returns {Decimal}
 */
export function fromScaled(digits, scale) {
  const negative = digits < 0n;
  let magnitude = negative ? -digits : digits;
  let currentScale = scale;

  while (currentScale > 0 && magnitude % TEN === 0n) {
    magnitude /= TEN;
    currentScale -= 1;
  }

  if (magnitude === 0n) {
    return Object.freeze({ sign: 0, digits: 0n, scale: 0 });
  }

  return Object.freeze({
    sign: negative ? -1 : 1,
    digits: magnitude,
    scale: currentScale,
  });
}

/**
 * Aceita `5`, `"5"`, `"1,5"`, `"1.5"`, `"-0,25"` e `"1e-7"`.
 *
 * @param {unknown} input
 * @param {string} [label] Nome do operando usado nas mensagens de erro.
 * @returns {Decimal}
 */
export function parseDecimal(input, label = 'operando') {
  let text;

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) throwInvalidOperand(label, input, 'NOT_FINITE');
    text = String(input);
  } else if (typeof input === 'bigint') {
    text = input.toString();
  } else if (typeof input === 'string') {
    text = input;
  } else {
    throwInvalidOperand(label, input, 'TYPE');
  }

  const trimmed = text.trim();
  if (trimmed === '') throwInvalidOperand(label, input, 'EMPTY');

  const match = OPERAND_PATTERN.exec(trimmed);
  if (match === null) throwInvalidOperand(label, input, 'FORMAT');

  const [, signPart, numericPart, exponentPart] = match;
  const exponent = exponentPart === undefined ? 0 : Number(exponentPart);
  const [integerPart, fractionPart = ''] = numericPart.split(/[.,]/);

  let digits = BigInt(`${integerPart === '' ? '0' : integerPart}${fractionPart}`);
  let scale = fractionPart.length - exponent;

  if (!Number.isSafeInteger(scale) || Math.abs(scale) > MAX_SCALE) {
    throwInvalidOperand(label, input, 'MAGNITUDE');
  }

  if (scale < 0) {
    digits *= pow10(-scale);
    scale = 0;
  }

  return fromScaled(signPart === '-' ? -digits : digits, scale);
}

/** Inteiro com sinal opcional; aceita vírgula ou ponto decimal e expoente. */
const OPERAND_PATTERN = /^([+-])?(\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE]([+-]?\d+))?$/;

/**
 * @param {Decimal} decimal
 * @returns {boolean}
 */
export function isIntegerValue(decimal) {
  return decimal.scale === 0;
}

/**
 * @param {Decimal} decimal
 * @returns {boolean}
 */
export function isZero(decimal) {
  return decimal.sign === 0;
}

/**
 * @param {Decimal} decimal
 * @returns {Decimal}
 */
export function negate(decimal) {
  if (decimal.sign === 0) return decimal;
  return fromScaled(-unscaled(decimal), decimal.scale);
}

/**
 * @param {Decimal} left
 * @param {Decimal} right
 * @returns {Decimal}
 */
export function add(left, right) {
  const scale = Math.max(left.scale, right.scale);
  const leftDigits = unscaled(left) * pow10(scale - left.scale);
  const rightDigits = unscaled(right) * pow10(scale - right.scale);
  return fromScaled(leftDigits + rightDigits, scale);
}

/**
 * @param {Decimal} left
 * @param {Decimal} right
 * @returns {Decimal}
 */
export function subtract(left, right) {
  return add(left, negate(right));
}

/**
 * @param {Decimal} left
 * @param {Decimal} right
 * @returns {Decimal}
 */
export function multiply(left, right) {
  return fromScaled(unscaled(left) * unscaled(right), left.scale + right.scale);
}

/**
 * Divisão com arredondamento half-up (afastado de zero) na precisão definida.
 *
 * @param {Decimal} left Dividendo.
 * @param {Decimal} right Divisor.
 * @param {{ maxDecimalPlaces?: number }} [options]
 * @returns {Decimal}
 * @throws {CalculatorError} `DIVISION_BY_ZERO` quando o divisor é zero.
 */
export function divide(left, right, options = {}) {
  const maxDecimalPlaces = options.maxDecimalPlaces ?? MAX_DECIMAL_PLACES;

  if (right.sign === 0) {
    throw new CalculatorError(
      ERROR_CODES.DIVISION_BY_ZERO,
      'Divisão por zero não é permitida.',
      { operand: 'operando B', value: '0' },
    );
  }

  if (left.sign === 0) return fromScaled(0n, 0);

  const numerator = left.digits * pow10(right.scale + maxDecimalPlaces);
  const denominator = right.digits * pow10(left.scale);

  let quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder * 2n >= denominator) quotient += 1n;

  return fromScaled(left.sign * right.sign < 0 ? -quotient : quotient, maxDecimalPlaces);
}

/**
 * Normaliza o valor de saída de uma operação: arredonda a uma precisão decimal
 * definida e remove zeros à direita supérfluos.
 *
 * @param {Decimal} decimal
 * @param {number} [maxDecimalPlaces]
 * @returns {Decimal}
 */
export function quantize(decimal, maxDecimalPlaces = MAX_DECIMAL_PLACES) {
  if (decimal.scale <= maxDecimalPlaces) return decimal;

  const factor = pow10(decimal.scale - maxDecimalPlaces);
  const signed = unscaled(decimal);
  let quotient = signed / factor;
  const remainder = signed % factor;
  const magnitude = remainder < 0n ? -remainder : remainder;

  if (magnitude * 2n >= factor) {
    quotient += signed < 0n ? -1n : 1n;
  }

  return fromScaled(quotient, maxDecimalPlaces);
}

/**
 * Serializa um decimal normalizado.
 * - Parte fracionária nula não produz casas decimais (`2.0` -> `2`).
 * - Não há zeros à direita nem zeros à esquerda supérfluos.
 * - O sinal negativo é preservado e `-0` é apresentado como `0`.
 *
 * @param {Decimal} decimal
 * @param {string} [decimalSeparator]
 * @returns {string}
 */
export function toPlainString(decimal, decimalSeparator = '.') {
  const signPrefix = decimal.sign < 0 ? '-' : '';
  const digits = decimal.digits.toString();

  if (decimal.scale === 0) return `${signPrefix}${digits}`;

  const padded = digits.padStart(decimal.scale + 1, '0');
  const splitAt = padded.length - decimal.scale;

  return `${signPrefix}${padded.slice(0, splitAt)}${decimalSeparator}${padded.slice(splitAt)}`;
}

/**
 * Forma canónica independente de locale (separador `.`), própria para
 * persistência, logs e comparações.
 *
 * @param {Decimal} decimal
 * @returns {string}
 */
export function toCanonicalString(decimal) {
  return toPlainString(decimal, '.');
}

/**
 * @param {Decimal} decimal
 * @returns {number}
 */
export function toNumber(decimal) {
  return Number(toCanonicalString(decimal));
}

/**
 * Apresenta um resultado (ou operando) segundo as regras de formatação:
 * precisão definida, sem zeros à direita, inteiros sem casas decimais.
 *
 * @param {Decimal | string | number | bigint} value
 * @param {{ decimalSeparator?: string, maxDecimalPlaces?: number }} [options]
 * @returns {string}
 */
export function formatDecimal(value, options = {}) {
  const {
    decimalSeparator = DEFAULT_DECIMAL_SEPARATOR,
    maxDecimalPlaces = MAX_DECIMAL_PLACES,
  } = options;

  const decimal = typeof value === 'object' && value !== null && 'digits' in value
    ? /** @type {Decimal} */ (value)
    : parseDecimal(value);

  return toPlainString(quantize(decimal, maxDecimalPlaces), decimalSeparator);
}
