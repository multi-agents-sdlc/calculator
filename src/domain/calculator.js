/**
 * Domínio da calculadora: operações puras e erros de domínio explícitos.
 *
 * Este módulo não conhece o terminal (nem readline, nem process.stdout), pelo que
 * pode ser reutilizado por qualquer transporte sem alterar as suas regras.
 */

export const ERROR_NAME = 'CalculatorError';

/**
 * Erro de domínio com código estável, seguro para apresentar ao utilizador.
 */
export class CalculatorError extends Error {
  /**
   * @param {string} code código estável do erro (ex.: DIVISION_BY_ZERO)
   * @param {string} message mensagem apresentável ao utilizador
   */
  constructor(code, message) {
    super(message);
    this.name = ERROR_NAME;
    this.code = code;
  }
}

/**
 * @param {number} result
 * @returns {number}
 */
function assertFinite(result) {
  if (!Number.isFinite(result)) {
    throw new CalculatorError(
      'RESULT_NOT_FINITE',
      'O resultado não é um número finito. Verifica os operandos.',
    );
  }

  return result;
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function add(a, b) {
  return assertFinite(a + b);
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function subtract(a, b) {
  return assertFinite(a - b);
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function multiply(a, b) {
  return assertFinite(a * b);
}

/**
 * @param {number} dividend
 * @param {number} divisor
 * @returns {number}
 */
export function divide(dividend, divisor) {
  if (divisor === 0) {
    throw new CalculatorError('DIVISION_BY_ZERO', 'Não é possível dividir por zero.');
  }

  return assertFinite(dividend / divisor);
}

/**
 * @param {number} base
 * @param {number} exponent
 * @returns {number}
 */
export function power(base, exponent) {
  return assertFinite(base ** exponent);
}

/**
 * @param {number} value
 * @returns {number}
 */
export function squareRoot(value) {
  if (value < 0) {
    throw new CalculatorError(
      'NEGATIVE_SQUARE_ROOT',
      'Não é possível calcular a raiz quadrada de um número negativo.',
    );
  }

  return assertFinite(Math.sqrt(value));
}
