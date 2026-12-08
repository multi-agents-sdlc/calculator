/**
 * Caso de uso: avaliar uma expressão introduzida pelo utilizador.
 *
 * Esta camada é a fronteira pública. Contrato:
 *  - nunca lança exceções;
 *  - devolve sempre um resultado discriminado (`ok: true` ou `ok: false`);
 *  - em erro devolve `code`/`type` estáveis, `message` legível e,
 *    quando aplicável, `position` (índice 0-based no texto original);
 *  - não guarda estado entre chamadas, pelo que o erro anterior não contamina
 *    a expressão seguinte.
 */

import {
  CalculatorError,
  ERROR_CODES,
  ERROR_MESSAGES,
  invalidInputError,
  notFiniteError,
  unexpectedError,
} from '../domain/errors.js';
import { evaluate } from '../domain/evaluator.js';

/**
 * @typedef {Readonly<{ ok: true, expression: string, value: number }>} EvaluationSuccess
 * @typedef {Readonly<{
 *   ok: false,
 *   code: string,
 *   type: string,
 *   message: string,
 *   position?: number,
 *   operator?: string,
 * }>} EvaluationFailure
 * @typedef {EvaluationSuccess | EvaluationFailure} EvaluationResult
 */

/**
 * @param {unknown} expression
 * @returns {EvaluationResult}
 */
export function evaluateExpression(expression) {
  if (typeof expression !== 'string' || expression.trim() === '') {
    return toFailure(invalidInputError(0));
  }

  try {
    const value = evaluate(expression);
    if (!Number.isFinite(value)) return toFailure(notFiniteError());
    return Object.freeze({ ok: true, expression, value });
  } catch (error) {
    // Barreira final: qualquer falha inesperada vira erro de domínio seguro,
    // sem stack trace nem detalhes internos a chegar ao utilizador.
    return toFailure(error instanceof CalculatorError ? error : unexpectedError());
  }
}

/**
 * Texto pronto a apresentar na interface.
 * @param {EvaluationResult} result
 * @returns {string}
 */
export function formatResult(result) {
  if (result && result.ok === true) return String(result.value);
  if (result && typeof result.message === 'string') return result.message;
  return ERROR_MESSAGES[ERROR_CODES.UNEXPECTED_ERROR];
}

/**
 * @param {CalculatorError} error
 * @returns {EvaluationFailure}
 */
function toFailure(error) {
  const code = error.code ?? ERROR_CODES.UNEXPECTED_ERROR;
  /** @type {{ ok: false, code: string, type: string, message: string, position?: number, operator?: string }} */
  const failure = {
    ok: false,
    code,
    type: code,
    message: error.message || ERROR_MESSAGES[ERROR_CODES.UNEXPECTED_ERROR],
  };
  if (error.position !== undefined) failure.position = error.position;
  if (error.operator !== undefined) failure.operator = error.operator;
  return Object.freeze(failure);
}
