/**
 * Sessão de cálculo do terminal.
 *
 * Coordena o domínio (avaliação de expressões), o registo no histórico da sessão
 * e a consulta desse histórico. O histórico é exclusivo da instância: uma nova
 * sessão começa sempre vazia.
 */

import { CalculationError, evaluateExpression, formatNumber } from './evaluator.js';
import { CalculationHistory, MAX_HISTORY_DISPLAY } from './history.js';

/**
 * @typedef {object} EvaluateSuccess
 * @property {true} ok
 * @property {string} display resultado formatado, tal como apresentado ao utilizador
 * @property {number} value resultado numérico
 * @property {number} position posição do registo criado na sessão
 */

/**
 * @typedef {object} EvaluateFailure
 * @property {false} ok
 * @property {string} message mensagem de erro apresentável
 */

export class CalculatorSession {
  /** @type {CalculationHistory} */
  #history = new CalculationHistory();

  /** @returns {number} número de cálculos registados na sessão ativa */
  get historySize() {
    return this.#history.size;
  }

  /**
   * Calcula a expressão e, em caso de sucesso, regista o cálculo na sessão.
   * O registo não altera o resultado nem o formato apresentado ao utilizador.
   * @param {string} input
   * @returns {EvaluateSuccess | EvaluateFailure}
   */
  evaluate(input) {
    const expression = typeof input === 'string' ? input.trim() : '';

    try {
      const value = evaluateExpression(expression);
      const display = formatNumber(value);
      const entry = this.#history.add(expression, display);

      return { ok: true, display, value, position: entry.position };
    } catch (error) {
      if (error instanceof CalculationError) {
        return { ok: false, message: error.message };
      }

      throw error;
    }
  }

  /**
   * Consulta o histórico da sessão ativa.
   * @param {number} [limit]
   * @returns {{ entries: Array<{ position: number, expression: string, result: string }>, total: number, omitted: number, limit: number }}
   */
  historyView(limit = MAX_HISTORY_DISPLAY) {
    return this.#history.recent(limit);
  }

  /**
   * Consulta um registo pela posição sequencial, sem alterar o estado da sessão.
   * @param {number} position
   * @returns {{ ok: boolean, entry?: { position: number, expression: string, result: string }, reason?: string, total?: number }}
   */
  entryAt(position) {
    return this.#history.at(position);
  }
}
