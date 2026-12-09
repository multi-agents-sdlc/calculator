import { ErrorCode } from './errors.js';
import { fail, ok } from './result.js';

/**
 * Operadores suportados pela calculadora.
 * @type {readonly string[]}
 */
export const KNOWN_OPERATORS = Object.freeze(['+', '-', '*', '/']);

/**
 * @param {number} left
 * @param {number} right
 * @returns {{ ok: true, value: number } | { ok: false, error: import('./errors.js').CalculatorError }}
 */
export function add(left, right) {
  const invalid = validateOperands(left, right);
  if (invalid) return invalid;
  return ensureFinite(left + right, { left, right, operator: '+' });
}

/**
 * @param {number} left
 * @param {number} right
 */
export function subtract(left, right) {
  const invalid = validateOperands(left, right);
  if (invalid) return invalid;
  return ensureFinite(left - right, { left, right, operator: '-' });
}

/**
 * @param {number} left
 * @param {number} right
 */
export function multiply(left, right) {
  const invalid = validateOperands(left, right);
  if (invalid) return invalid;
  return ensureFinite(left * right, { left, right, operator: '*' });
}

/**
 * Divisão com regra de domínio explícita: divisor 0 devolve erro
 * (`DIVISION_BY_ZERO`), nunca um valor.
 *
 * @param {number} left
 * @param {number} right
 */
export function divide(left, right) {
  const invalid = validateOperands(left, right);
  if (invalid) return invalid;
  if (right === 0) {
    return fail(ErrorCode.DIVISION_BY_ZERO, { left, right, operator: '/' });
  }
  return ensureFinite(left / right, { left, right, operator: '/' });
}

/**
 * Mapa operador -> operação, usado pelo avaliador.
 * @type {Readonly<Record<string, (left: number, right: number) => any>>}
 */
export const OPERATIONS = Object.freeze({
  '+': add,
  '-': subtract,
  '*': multiply,
  '/': divide,
});

/**
 * Avalia uma expressão já analisada (`parseExpression`).
 *
 * @param {{ leftOperand: number, operator: string, rightOperand: number }} expression
 */
export function evaluate({ leftOperand, operator, rightOperand } = /** @type {any} */ ({})) {
  const operation = OPERATIONS[operator];
  if (!operation) {
    return fail(ErrorCode.UNKNOWN_OPERATOR, { operator });
  }
  return operation(leftOperand, rightOperand);
}

/**
 * @param {unknown} left
 * @param {unknown} right
 * @returns {{ ok: false, error: import('./errors.js').CalculatorError } | null}
 */
function validateOperands(left, right) {
  if (typeof left !== 'number' || typeof right !== 'number') {
    return fail(ErrorCode.NOT_A_NUMBER, { left, right });
  }
  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return fail(ErrorCode.NOT_A_NUMBER, { left, right });
  }
  return null;
}

/**
 * @param {number} value
 * @param {Record<string, unknown>} details
 */
function ensureFinite(value, details) {
  if (!Number.isFinite(value)) {
    return fail(ErrorCode.RESULT_NOT_FINITE, { ...details });
  }
  return ok(value);
}
