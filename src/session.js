/**
 * Sessão de cálculo em terminal: executa expressões e expõe o histórico da
 * sessão ativa. A camada de apresentação (CLI) só imprime `lines`; toda a
 * decisão sobre mensagens de estado vive aqui.
 */

import { evaluateExpression, formatNumber } from './expression.js';
import { CalculationHistory, HISTORY_DISPLAY_LIMIT } from './history.js';

/** Comandos aceites para consultar o histórico. */
export const HISTORY_COMMANDS = Object.freeze(['/history', '/historico']);
/** Comandos aceites para terminar a sessão. */
export const EXIT_COMMANDS = Object.freeze(['/exit', '/quit', '/sair']);

const POSITION_PATTERN = /^[0-9]+$/;

export const INVALID_POSITION_MESSAGE =
  'Erro: posição inválida. Use /history para a lista ou /history <posição> com um número inteiro positivo.';

/**
 * @typedef {object} SessionOutcome
 * @property {'result'|'error'|'history-list'|'history-entry'|'history-error'|'exit'|'empty'} kind
 * @property {boolean} ok
 * @property {string[]} lines
 */

export class CalculationSession {
  /** @type {CalculationHistory} */
  #history = new CalculationHistory();
  /** @type {number} */
  #displayLimit;
  /** @type {string | null} */
  #lastResult = null;

  /**
   * @param {{displayLimit?: number}} [options]
   */
  constructor({ displayLimit = HISTORY_DISPLAY_LIMIT } = {}) {
    this.#displayLimit = displayLimit;
  }

  /** @returns {number} */
  get displayLimit() {
    return this.#displayLimit;
  }

  /** @returns {CalculationHistory} */
  get history() {
    return this.#history;
  }

  /** @returns {string | null} Último resultado apresentado ao utilizador. */
  get lastResult() {
    return this.#lastResult;
  }

  /**
   * Processa uma linha introduzida no terminal.
   *
   * @param {string} input
   * @returns {SessionOutcome}
   */
  execute(input) {
    const raw = typeof input === 'string' ? input.trim() : '';

    if (raw === '') {
      return { kind: 'empty', ok: true, lines: [] };
    }

    const [command, ...rest] = raw.split(/\s+/);

    if (EXIT_COMMANDS.includes(command)) {
      return { kind: 'exit', ok: true, lines: [] };
    }

    if (HISTORY_COMMANDS.includes(command)) {
      return this.#queryHistory(rest.join(' ').trim());
    }

    return this.#calculate(raw);
  }

  /**
   * @param {string} argument
   * @returns {SessionOutcome}
   */
  #queryHistory(argument) {
    if (argument === '') {
      const listing = this.#history.formatList(this.#displayLimit);
      return {
        kind: 'history-list',
        ok: true,
        lines: listing.lines,
      };
    }

    if (!POSITION_PATTERN.test(argument)) {
      return { kind: 'history-error', ok: false, lines: [INVALID_POSITION_MESSAGE] };
    }

    const position = Number(argument);

    if (!Number.isSafeInteger(position)) {
      return { kind: 'history-error', ok: false, lines: [INVALID_POSITION_MESSAGE] };
    }

    const entry = this.#history.formatEntry(position);

    return {
      kind: entry.ok ? 'history-entry' : 'history-error',
      ok: entry.ok,
      lines: entry.lines,
    };
  }

  /**
   * @param {string} expression
   * @returns {SessionOutcome}
   */
  #calculate(expression) {
    const evaluation = evaluateExpression(expression);

    if (!evaluation.ok) {
      return { kind: 'error', ok: false, lines: [`Erro: ${evaluation.error}.`] };
    }

    const result = formatNumber(evaluation.value);
    const entry = this.#history.record(expression, result);
    this.#lastResult = entry.result;

    return {
      kind: 'result',
      ok: true,
      lines: [`${entry.expression} = ${entry.result}`],
    };
  }
}
