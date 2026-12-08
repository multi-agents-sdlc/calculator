import { CalculatorError, ERROR_CODES, isCalculatorError } from './errors.js';
import {
  DEFAULT_DECIMAL_SEPARATOR,
  MAX_DECIMAL_PLACES,
  add as addDecimals,
  divide as divideDecimals,
  isIntegerValue,
  multiply as multiplyDecimals,
  parseDecimal,
  quantize,
  subtract as subtractDecimals,
  toCanonicalString,
  toNumber,
  toPlainString,
} from './decimal.js';

/** Operadores canónicos expostos pela aplicação. */
export const OPERATORS = Object.freeze({
  ADDITION: '+',
  SUBTRACTION: '-',
  MULTIPLICATION: '*',
  DIVISION: '/',
});

/** Alias aceites na entrada (teclado, ecrã e texto em português). */
const OPERATOR_ALIASES = new Map([
  ['+', OPERATORS.ADDITION],
  ['soma', OPERATORS.ADDITION],
  ['somar', OPERATORS.ADDITION],
  ['add', OPERATORS.ADDITION],
  ['-', OPERATORS.SUBTRACTION],
  ['−', OPERATORS.SUBTRACTION],
  ['subtracao', OPERATORS.SUBTRACTION],
  ['subtração', OPERATORS.SUBTRACTION],
  ['subtrair', OPERATORS.SUBTRACTION],
  ['sub', OPERATORS.SUBTRACTION],
  ['*', OPERATORS.MULTIPLICATION],
  ['x', OPERATORS.MULTIPLICATION],
  ['×', OPERATORS.MULTIPLICATION],
  ['multiplicacao', OPERATORS.MULTIPLICATION],
  ['multiplicação', OPERATORS.MULTIPLICATION],
  ['multiplicar', OPERATORS.MULTIPLICATION],
  ['mul', OPERATORS.MULTIPLICATION],
  ['/', OPERATORS.DIVISION],
  ['÷', OPERATORS.DIVISION],
  ['divisao', OPERATORS.DIVISION],
  ['divisão', OPERATORS.DIVISION],
  ['dividir', OPERATORS.DIVISION],
  ['div', OPERATORS.DIVISION],
]);

/**
 * Normaliza o operador recebido para um dos símbolos canónicos.
 *
 * @param {unknown} operator
 * @returns {string}
 * @throws {CalculatorError} `UNSUPPORTED_OPERATOR`
 */
export function normalizeOperator(operator) {
  if (typeof operator !== 'string') {
    throw new CalculatorError(
      ERROR_CODES.UNSUPPORTED_OPERATOR,
      'Operador tem de ser texto.',
      { operator: String(operator) },
    );
  }

  const symbol = OPERATOR_ALIASES.get(operator.trim().toLowerCase());
  if (symbol === undefined) {
    throw new CalculatorError(
      ERROR_CODES.UNSUPPORTED_OPERATOR,
      `Operador não suportado: "${operator.trim()}".`,
      { operator },
    );
  }

  return symbol;
}

/**
 * @typedef {Readonly<{
 *   operator: string,
 *   operands: ReadonlyArray<string>,
 *   canonical: string,
 *   display: string,
 *   value: number,
 *   isInteger: boolean,
 * }>} CalculationResult
 */

/**
 * Executa uma operação aritmética e devolve o resultado já normalizado.
 *
 * O valor interno é calculado com aritmética decimal exata; só no fim é
 * arredondado à precisão definida e formatado. As regras aritméticas não são
 * alteradas por esta normalização.
 *
 * @param {string | number | bigint} left Operando A.
 * @param {string} operator Operador (`+`, `-`, `*`, `/` e alias).
 * @param {string | number | bigint} right Operando B.
 * @param {{ decimalSeparator?: string, maxDecimalPlaces?: number }} [options]
 * @returns {CalculationResult}
 * @throws {CalculatorError} `INVALID_OPERAND`, `DIVISION_BY_ZERO`, `UNSUPPORTED_OPERATOR`.
 */
export function calculate(left, operator, right, options = {}) {
  const {
    decimalSeparator = DEFAULT_DECIMAL_SEPARATOR,
    maxDecimalPlaces = MAX_DECIMAL_PLACES,
  } = options;

  const symbol = normalizeOperator(operator);
  const leftOperand = parseDecimal(left, 'operando A');
  const rightOperand = parseDecimal(right, 'operando B');

  /** @type {import('./decimal.js').Decimal} */
  let raw;
  switch (symbol) {
    case OPERATORS.ADDITION:
      raw = addDecimals(leftOperand, rightOperand);
      break;
    case OPERATORS.SUBTRACTION:
      raw = subtractDecimals(leftOperand, rightOperand);
      break;
    case OPERATORS.MULTIPLICATION:
      raw = multiplyDecimals(leftOperand, rightOperand);
      break;
    case OPERATORS.DIVISION:
      raw = divideDecimals(leftOperand, rightOperand, { maxDecimalPlaces });
      break;
    default:
      throw new CalculatorError(
        ERROR_CODES.UNSUPPORTED_OPERATOR,
        `Operador não suportado: "${symbol}".`,
        { operator: symbol },
      );
  }

  const value = quantize(raw, maxDecimalPlaces);

  return Object.freeze({
    operator: symbol,
    operands: Object.freeze([
      toCanonicalString(leftOperand),
      toCanonicalString(rightOperand),
    ]),
    canonical: toCanonicalString(value),
    display: toPlainString(value, decimalSeparator),
    value: toNumber(value),
    isInteger: isIntegerValue(value),
  });
}

/**
 * Variante de {@link calculate} que devolve um resultado discriminado, útil
 * para a camada de apresentação (mostrar o erro junto da ação que o causou).
 *
 * @param {string | number | bigint} left
 * @param {string} operator
 * @param {string | number | bigint} right
 * @param {{ decimalSeparator?: string, maxDecimalPlaces?: number }} [options]
 * @returns {{ ok: true, result: CalculationResult } | { ok: false, error: Readonly<{ code: string, message: string, details: Record<string, unknown> }> }}
 */
export function calculateSafely(left, operator, right, options = {}) {
  try {
    return Object.freeze({ ok: true, result: calculate(left, operator, right, options) });
  } catch (error) {
    if (!isCalculatorError(error)) throw error;
    return Object.freeze({
      ok: false,
      error: Object.freeze({
        code: error.code,
        message: error.message,
        details: error.details,
      }),
    });
  }
}
