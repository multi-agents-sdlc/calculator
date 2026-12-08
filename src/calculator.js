import {
  ErrorCode,
  ExpressionError,
  INTERNAL_ERROR_MESSAGE,
} from './errors.js';
import { parse } from './parser.js';
import { tokenize } from './tokenizer.js';

/**
 * @typedef {{ code: string, message: string, position: number | null, operator: string | null }} PublicError
 * @typedef {{ ok: true, value: number } | { ok: false, error: PublicError }} CalculationResult
 */

/**
 * @param {PublicError} error
 * @returns {PublicError}
 */
const freezeError = (error) => Object.freeze(error);

/**
 * Avalia uma expressão sem nunca lançar exceções para o chamador.
 *
 * Contrato:
 * - Sucesso: `{ ok: true, value }`.
 * - Erro de utilização: `{ ok: false, error: { code, message, position, operator } }`
 *   com `position` (0-based) do primeiro carácter problemático quando aplicável.
 * - Erros inesperados são convertidos em `INTERNAL_ERROR` sem detalhes internos.
 *
 * A função é pura: não guarda estado, pelo que repetir a mesma entrada produz
 * exatamente o mesmo resultado e uma entrada inválida não contamina a seguinte.
 *
 * @param {unknown} expression
 * @returns {CalculationResult}
 */
export function evaluateExpression(expression) {
  try {
    const value = parse(tokenize(expression));
    return Object.freeze({ ok: true, value });
  } catch (error) {
    if (error instanceof ExpressionError) {
      return Object.freeze({
        ok: false,
        error: freezeError({
          code: error.code,
          message: error.message,
          position: error.position,
          operator: error.operator,
        }),
      });
    }

    return Object.freeze({
      ok: false,
      error: freezeError({
        code: ErrorCode.INTERNAL_ERROR,
        message: INTERNAL_ERROR_MESSAGE,
        position: null,
        operator: null,
      }),
    });
  }
}

/**
 * Sessão de calculadora: reutilizável após erros, sem estado partilhado entre
 * submissões (o estado da sessão anterior não contamina a execução seguinte).
 */
export function createCalculatorSession() {
  return Object.freeze({
    /**
     * @param {unknown} expression
     * @returns {CalculationResult}
     */
    submit(expression) {
      return evaluateExpression(expression);
    },
  });
}
