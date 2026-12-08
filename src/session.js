/**
 * Sessão de calculadora: converte entrada crua num resultado apresentável.
 *
 * `submit` nunca lança. Devolve sempre um objeto com `ok`, de modo a que a
 * aplicação continue em execução e o utilizador possa corrigir a entrada e
 * tentar novamente na mesma sessão.
 */

import { calculate, formatResult } from './calculator.js';
import { toErrorCode, toFriendlyMessage } from './errors.js';
import { validateCalculationInput } from './validation.js';

/**
 * @typedef {object} SessionSuccess
 * @property {true} ok
 * @property {number} value
 * @property {string} display
 * @property {{ left: number, operator: string, right: number }} input
 *
 * @typedef {object} SessionFailure
 * @property {false} ok
 * @property {string} code
 * @property {string} message
 * @property {string} display
 */

/**
 * @param {{ calculator?: (left: number, operator: string, right: number) => number }} [options]
 */
export function createCalculatorSession({ calculator = calculate } = {}) {
  return {
    /**
     * @param {{ left?: unknown, operator?: unknown, right?: unknown }} [rawInput]
     * @returns {SessionSuccess | SessionFailure}
     */
    submit(rawInput) {
      try {
        const input = validateCalculationInput(rawInput);
        const value = calculator(input.left, input.operator, input.right);

        return { ok: true, value, display: formatResult(value), input };
      } catch (error) {
        const message = toFriendlyMessage(error);

        return { ok: false, code: toErrorCode(error), message, display: message };
      }
    },
  };
}
