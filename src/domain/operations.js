import { ERROR_CODES, failure, success } from './errors.js';

/**
 * Operadores suportados pela calculadora.
 * Fonte unica de verdade usada pelo parser e pela documentacao.
 */
export const SUPPORTED_OPERATORS = Object.freeze(['+', '-', '*', '/']);

/**
 * @param {number} left
 * @param {number} right
 * @returns {number}
 */
export function add(left, right) {
  return left + right;
}

/**
 * @param {number} left
 * @param {number} right
 * @returns {number}
 */
export function subtract(left, right) {
  return left - right;
}

/**
 * @param {number} left
 * @param {number} right
 * @returns {number}
 */
export function multiply(left, right) {
  return left * right;
}

/**
 * A divisao e uma funcao parcial: devolve erro de dominio em vez de um valor
 * quando o divisor e zero (nao lanca excecao, para o chamador poder continuar
 * o ciclo de interacao).
 *
 * @param {number} left
 * @param {number} right
 * @returns {{ ok: true, value: number } | { ok: false, error: { code: string } }}
 */
export function divide(left, right) {
  if (right === 0) {
    return failure(ERROR_CODES.DIVISION_BY_ZERO);
  }
  return success(left / right);
}

/**
 * Aplica um operador a dois operandos.
 *
 * @param {{ left: number, operator: string, right: number }} expression
 * @returns {{ ok: true, value: number } | { ok: false, error: { code: string } }}
 */
export function calculate(expression) {
  if (!isExpressionLike(expression)) {
    return failure(ERROR_CODES.INVALID_FORMAT);
  }

  const { left, operator, right } = expression;

  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return failure(ERROR_CODES.INVALID_NUMBER);
  }

  switch (operator) {
    case '+':
      return success(add(left, right));
    case '-':
      return success(subtract(left, right));
    case '*':
      return success(multiply(left, right));
    case '/':
      return divide(left, right);
    default:
      return failure(ERROR_CODES.UNKNOWN_OPERATOR);
  }
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
function isExpressionLike(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    'left' in value &&
    'operator' in value &&
    'right' in value
  );
}
