import { CalculatorError } from '../domain/errors.js';
import { calculate } from '../domain/operations.js';

/**
 * Aceita apenas notação decimal simples (opcionalmente com expoente).
 * `parseFloat` é demasiado permissivo: `parseFloat('12abc') === 12`.
 */
const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/**
 * Converte a entrada bruta do utilizador num número, ou `null` se inválida.
 *
 * @param {unknown} raw
 * @returns {number | null}
 */
export function parseNumber(raw) {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed === '' || !NUMBER_PATTERN.test(trimmed)) {
    return null;
  }
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

/**
 * @typedef {Object} EvaluationSuccess
 * @property {true} ok
 * @property {number} result
 *
 * @typedef {Object} EvaluationFailure
 * @property {false} ok
 * @property {string} code
 * @property {string} message
 *
 * @typedef {EvaluationSuccess | EvaluationFailure} Evaluation
 */

/**
 * Caso de uso: interpretar a entrada do utilizador, aplicar a operação e
 * devolver um resultado observável (sucesso ou erro recuperável).
 *
 * Nunca lança erros de domínio: a CLI decide como apresentar a falha e
 * continua disponível para novas operações.
 *
 * @param {string} operationId
 * @param {unknown} leftInput
 * @param {unknown} rightInput
 * @returns {Evaluation}
 */
export function evaluate(operationId, leftInput, rightInput) {
  const left = parseNumber(leftInput);
  if (left === null) {
    return invalidOperand(leftInput);
  }

  const right = parseNumber(rightInput);
  if (right === null) {
    return invalidOperand(rightInput);
  }

  try {
    return { ok: true, result: calculate(operationId, left, right) };
  } catch (error) {
    if (error instanceof CalculatorError) {
      return { ok: false, code: error.code, message: error.message };
    }
    throw error;
  }
}

/**
 * @param {unknown} raw
 * @returns {EvaluationFailure}
 */
function invalidOperand(raw) {
  const received = typeof raw === 'string' ? raw.trim() : String(raw);
  return {
    ok: false,
    code: 'INVALID_OPERAND',
    message: `Entrada inválida: "${received}" não é um número válido.`,
  };
}
