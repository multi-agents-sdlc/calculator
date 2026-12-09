/**
 * Operações aritméticas puras da calculadora.
 *
 * Este módulo não conhece menu, teclado ou consola: recebe números, devolve
 * números e falha com erros tipados para que a camada de apresentação possa
 * decidir a mensagem a mostrar ao utilizador.
 */

/** Identificadores estáveis das operações suportadas. */
export const OPERATIONS = Object.freeze({
  ADDITION: 'add',
  SUBTRACTION: 'subtract',
  MULTIPLICATION: 'multiply',
  DIVISION: 'divide',
});

/** Erro de domínio: divisão por zero. */
export class DivisionByZeroError extends Error {
  constructor() {
    super('Não é possível dividir por zero.');
    this.name = 'DivisionByZeroError';
  }
}

/**
 * Valida um operando numérico.
 *
 * @param {unknown} value
 * @param {string} [label]
 * @returns {number}
 */
function assertOperand(value, label = 'operando') {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`O ${label} tem de ser um número finito.`);
  }
  return value;
}

/**
 * Remove ruído de vírgula flutuante (ex.: 0.1 + 0.2) sem perder precisão útil.
 *
 * @param {number} value
 * @returns {number}
 */
export function normalizeResult(value) {
  if (!Number.isFinite(value)) {
    throw new RangeError('O resultado não é um número finito.');
  }
  if (Number.isInteger(value)) {
    return value === 0 ? 0 : value; // normaliza -0 para 0
  }
  return Number.parseFloat(value.toPrecision(15));
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function add(a, b) {
  return normalizeResult(assertOperand(a, 'primeiro operando') + assertOperand(b, 'segundo operando'));
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function subtract(a, b) {
  return normalizeResult(assertOperand(a, 'primeiro operando') - assertOperand(b, 'segundo operando'));
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function multiply(a, b) {
  return normalizeResult(assertOperand(a, 'primeiro operando') * assertOperand(b, 'segundo operando'));
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {number}
 * @throws {DivisionByZeroError} quando o divisor é zero.
 */
export function divide(a, b) {
  const dividend = assertOperand(a, 'primeiro operando');
  const divisor = assertOperand(b, 'segundo operando');
  if (divisor === 0) {
    throw new DivisionByZeroError();
  }
  return normalizeResult(dividend / divisor);
}

/**
 * Despacha a operação pedida.
 *
 * @param {string} operation Um dos valores de {@link OPERATIONS}.
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function applyOperation(operation, a, b) {
  switch (operation) {
    case OPERATIONS.ADDITION:
      return add(a, b);
    case OPERATIONS.SUBTRACTION:
      return subtract(a, b);
    case OPERATIONS.MULTIPLICATION:
      return multiply(a, b);
    case OPERATIONS.DIVISION:
      return divide(a, b);
    default:
      throw new RangeError(`Operação desconhecida: ${String(operation)}`);
  }
}
