import { DivisionByZeroError } from './errors.js';

/**
 * Operações aritméticas básicas.
 *
 * Este módulo é puro: não lê input, não escreve output e não conhece o terminal.
 */

/** Operadores aceites, pela ordem em que são apresentados na ajuda. */
export const OPERATORS = Object.freeze(['+', '-', '*', '/']);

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
 * @param {number} left
 * @param {number} right
 * @returns {number}
 * @throws {DivisionByZeroError} quando o divisor é zero
 */
export function divide(left, right) {
  if (right === 0) {
    throw new DivisionByZeroError();
  }
  return left / right;
}

/** @type {ReadonlyMap<string, (left: number, right: number) => number>} */
const OPERATIONS = new Map([
  ['+', add],
  ['-', subtract],
  ['*', multiply],
  ['/', divide],
]);

/**
 * @param {string} token
 * @returns {boolean} `true` se o token for um operador suportado
 */
export function isOperator(token) {
  return OPERATIONS.has(token);
}

/**
 * Aplica o operador indicado aos dois operandos.
 *
 * @param {string} operator
 * @param {number} left
 * @param {number} right
 * @returns {number}
 * @throws {DivisionByZeroError} na divisão por zero
 */
export function applyOperator(operator, left, right) {
  const operation = OPERATIONS.get(operator);
  if (!operation) {
    throw new Error(`operador não suportado: ${String(operator)}`);
  }
  return operation(left, right);
}
