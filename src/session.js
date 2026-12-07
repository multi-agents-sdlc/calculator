/**
 * Sessão de cálculo do terminal.
 *
 * A sessão é dona do registo em memória dos cálculos concluídos com sucesso
 * (`History`). Quando a sessão termina, o registo desaparece com ela: uma nova
 * sessão começa com o histórico vazio e com a posição sequencial a partir de 1.
 */

import { DEFAULT_HISTORY_LIMIT, History } from './history.js';
import { EvaluationError, evaluate, formatNumber } from './evaluator.js';

export const COMMAND_PREFIX = ':';
export const HISTORY_COMMAND = ':history';
export const SHOW_COMMAND = ':show';
export const HELP_COMMAND = ':help';
export const QUIT_COMMAND = ':quit';

export const EMPTY_HISTORY_MESSAGE = 'Histórico vazio: ainda não há cálculos nesta sessão.';

/**
 * @typedef {object} SessionOutcome
 * @property {boolean} ok Indica se a entrada foi processada sem erro.
 * @property {'result' | 'history' | 'entry' | 'error' | 'help' | 'quit' | 'empty'} kind
 * @property {string} output Texto a escrever no terminal (pode ser multi-linha ou vazio).
 */

/**
 * @param {import('./history.js').HistoryEntry} entry
 * @returns {string}
 */
export function formatHistoryEntry(entry) {
  return `#${entry.position}  ${entry.expression} = ${entry.result}`;
}

/**
 * @param {import('./history.js').HistoryEntry} entry
 * @returns {string}
 */
function formatEntryDetail(entry) {
  return [`Posição: ${entry.position}`, `Expressão: ${entry.expression}`, `Resultado: ${entry.result}`].join('\n');
}

function helpText() {
  return [
    'Comandos disponíveis:',
    `  ${HISTORY_COMMAND}        mostra os cálculos registados na sessão (mais recentes primeiro até ao limite)`,
    `  ${SHOW_COMMAND} <posição> mostra a expressão e o resultado de um registo`,
    `  ${HELP_COMMAND}          mostra esta ajuda`,
    `  ${QUIT_COMMAND}          termina a sessão`,
    'Qualquer outra entrada é avaliada como expressão aritmética.',
  ].join('\n');
}

/**
 * @param {object} [options]
 * @param {History} [options.history] Registo da sessão (injetável para testes).
 * @param {number} [options.historyLimit] Limite de registos apresentados na consulta.
 */
export function createSession({ history = new History(), historyLimit = DEFAULT_HISTORY_LIMIT } = {}) {
  const limit = Number.isInteger(historyLimit) && historyLimit > 0 ? historyLimit : DEFAULT_HISTORY_LIMIT;

  /** @type {string | null} */
  let lastResult = null;

  /**
   * Registo best-effort: uma falha inesperada ao escrever o histórico nunca
   * pode alterar o resultado apresentado nem provocar erro adicional.
   *
   * @param {string} expression
   * @param {string} result
   */
  function record(expression, result) {
    try {
      history.append(expression, result);
    } catch {
      // Silencioso por contrato: o utilizador continua a ver o resultado.
    }
  }

  /**
   * @param {string} expression
   * @returns {SessionOutcome}
   */
  function calculate(expression) {
    let result;
    try {
      result = formatNumber(evaluate(expression));
    } catch (error) {
      if (error instanceof EvaluationError) {
        return { ok: false, kind: 'error', output: `Erro: ${error.message}` };
      }
      throw error;
    }

    record(expression, result);
    lastResult = result;

    return { ok: true, kind: 'result', output: result };
  }

  /** @returns {SessionOutcome} */
  function showHistory() {
    if (history.size === 0) {
      return { ok: true, kind: 'history', output: EMPTY_HISTORY_MESSAGE };
    }

    const entries = history.recent(limit);
    const header =
      history.size > entries.length
        ? `Histórico (últimos ${entries.length} de ${history.size} registos):`
        : `Histórico (${history.size} registo(s)):`;

    return {
      ok: true,
      kind: 'history',
      output: [header, ...entries.map((entry) => `  ${formatHistoryEntry(entry)}`)].join('\n'),
    };
  }

  /**
   * @param {string} rawPosition
   * @returns {SessionOutcome}
   */
  function showPosition(rawPosition) {
    const trimmed = rawPosition.trim();

    if (!/^\d+$/.test(trimmed) || Number(trimmed) < 1) {
      return {
        ok: false,
        kind: 'error',
        output: `Erro: indica uma posição válida, por exemplo "${SHOW_COMMAND} 1".`,
      };
    }

    const position = Number(trimmed);
    const entry = history.findByPosition(position);

    if (entry === null) {
      const detail =
        history.size === 0 ? ' O histórico desta sessão está vazio.' : ` O histórico tem ${history.size} registo(s).`;
      return {
        ok: false,
        kind: 'error',
        output: `Erro: não existe registo na posição ${position}.${detail}`,
      };
    }

    return { ok: true, kind: 'entry', output: formatEntryDetail(entry) };
  }

  /**
   * Processa uma linha do terminal.
   *
   * @param {string} line
   * @returns {SessionOutcome}
   */
  function handle(line) {
    const input = typeof line === 'string' ? line.trim() : '';

    if (input === '') {
      return { ok: true, kind: 'empty', output: '' };
    }

    if (input.startsWith(COMMAND_PREFIX)) {
      const [command, ...rest] = input.split(/\s+/);
      switch (command.toLowerCase()) {
        case HISTORY_COMMAND:
          return showHistory();
        case SHOW_COMMAND:
          return showPosition(rest.join(' '));
        case HELP_COMMAND:
          return { ok: true, kind: 'help', output: helpText() };
        case QUIT_COMMAND:
          return { ok: true, kind: 'quit', output: 'Sessão terminada.' };
        default:
          return { ok: false, kind: 'error', output: `Erro: comando desconhecido "${command}". Usa ${HELP_COMMAND}.` };
      }
    }

    return calculate(input);
  }

  return Object.freeze({
    handle,
    /** Registo em memória, com o ciclo de vida desta sessão. */
    history,
    /** Limite de registos apresentados em ${HISTORY_COMMAND}. */
    historyLimit: limit,
    /** Último resultado apresentado ao utilizador (null se ainda não houve cálculo). */
    get lastResult() {
      return lastResult;
    },
  });
}
