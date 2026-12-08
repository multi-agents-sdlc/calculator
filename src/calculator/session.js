/**
 * Sessão de cálculo: coordena leitura de entrada, avaliação e histórico.
 *
 * Regras da sessão:
 * - cada cálculo bem-sucedido cria um registo e atualiza o último resultado;
 * - o comando de histórico nunca cria registos nem altera o último resultado;
 * - o histórico é exclusivo da sessão (vive apenas em memória).
 */

import { parseInput } from './commands.js';
import { CalculationError, evaluateExpression } from './evaluator.js';
import { formatResult } from './format.js';
import { SessionHistory } from './history.js';
import {
  DEFAULT_HISTORY_LIMIT,
  INVALID_HISTORY_COMMAND_MESSAGE,
  buildHistoryEntryLookup,
  buildHistoryLines,
} from './historyReport.js';

/**
 * @typedef {object} ExecutionResult
 * @property {boolean} ok indica se a entrada foi processada com sucesso
 * @property {'calculation'|'history'|'error'|'exit'} kind tipo de saída produzida
 * @property {string[]} lines linhas a imprimir no terminal
 */

export class CalculatorSession {
  /** @type {SessionHistory} */
  #history = new SessionHistory();

  /** @type {number|null} */
  #lastResult = null;

  /** @type {number} */
  #historyLimit;

  /**
   * @param {{historyLimit?: number}} [options]
   */
  constructor({ historyLimit = DEFAULT_HISTORY_LIMIT } = {}) {
    this.#historyLimit = Math.max(1, Math.trunc(historyLimit));
  }

  /**
   * Histórico da sessão ativa.
   * @returns {SessionHistory}
   */
  get history() {
    return this.#history;
  }

  /**
   * Último resultado calculado com sucesso na sessão.
   * @returns {number|null}
   */
  get lastResult() {
    return this.#lastResult;
  }

  /**
   * Limite de apresentação usado na listagem do histórico.
   * @returns {number}
   */
  get historyLimit() {
    return this.#historyLimit;
  }

  /**
   * Processa uma linha introduzida no terminal.
   *
   * @param {string} rawInput
   * @returns {ExecutionResult}
   */
  execute(rawInput) {
    const parsed = parseInput(rawInput);

    switch (parsed.type) {
      case 'exit':
        return { ok: true, kind: 'exit', lines: [] };

      case 'invalid-history-command':
        return { ok: false, kind: 'error', lines: [INVALID_HISTORY_COMMAND_MESSAGE] };

      case 'history':
        return this.#handleHistory(parsed.position);

      case 'expression':
      default:
        return this.#handleExpression(parsed.expression);
    }
  }

  /**
   * @param {string} expression
   * @returns {ExecutionResult}
   */
  #handleExpression(expression) {
    try {
      const result = evaluateExpression(expression);

      this.#history.add({ expression: expression.trim(), result });
      this.#lastResult = result;

      return { ok: true, kind: 'calculation', lines: [formatResult(result)] };
    } catch (error) {
      if (error instanceof CalculationError) {
        return { ok: false, kind: 'error', lines: [error.message] };
      }
      throw error;
    }
  }

  /**
   * @param {number|null} position
   * @returns {ExecutionResult}
   */
  #handleHistory(position) {
    if (position === null) {
      return {
        ok: true,
        kind: 'history',
        lines: buildHistoryLines(this.#history, { limit: this.#historyLimit }),
      };
    }

    const lookup = buildHistoryEntryLookup(this.#history, position);

    return { ok: lookup.ok, kind: 'history', lines: lookup.lines };
  }
}
