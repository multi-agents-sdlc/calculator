/**
 * Sessão da calculadora: interpreta cada linha submetida e decide se é um
 * comando interno (`history`, `help`, `exit`) ou uma expressão aritmética.
 *
 * Regra central: só cálculos avaliados com sucesso entram no histórico.
 * Comandos de consulta e linhas com erro nunca são registados.
 */

import { evaluate } from './evaluator.js';
import { DEFAULT_HISTORY_LIMIT, SessionHistory, renderHistoryLines } from './history.js';

/** Mensagem de erro de utilização do comando `history`. */
export const HISTORY_USAGE_MESSAGE = 'Utilização: history [N] — N tem de ser um número inteiro positivo.';

/** Linhas apresentadas pelo comando `help`. */
export const HELP_LINES = [
  'Comandos disponíveis:',
  '  <expressão>   Avalia uma expressão aritmética (ex.: 2+3).',
  `  history       Lista os últimos ${DEFAULT_HISTORY_LIMIT} cálculos da sessão.`,
  '  history N     Lista os últimos N cálculos da sessão.',
  '  help          Mostra esta ajuda.',
  '  exit          Termina a sessão.',
];

/** Nomes reconhecidos como comandos internos. */
const COMMANDS = new Set(['history', 'help', 'exit', 'quit']);

/**
 * @typedef {object} SubmitResult
 * @property {string[]} lines Linhas a apresentar ao utilizador.
 * @property {number} exitCode Código de saída do processamento da linha.
 * @property {boolean} shouldExit Indica se a sessão deve terminar.
 */

export class CalculatorSession {
  /** @type {SessionHistory} */
  #history = new SessionHistory();

  /** Histórico da sessão ativa. @returns {SessionHistory} */
  get history() {
    return this.#history;
  }

  /**
   * Processa uma linha submetida na sessão interativa.
   *
   * @param {string} input Linha tal como escrita pelo utilizador.
   * @returns {SubmitResult}
   */
  submit(input) {
    const raw = typeof input === 'string' ? input : '';
    const trimmed = raw.trim();

    if (trimmed === '') {
      return { lines: [], exitCode: 0, shouldExit: false };
    }

    const [head, ...rest] = trimmed.split(/\s+/);
    const command = head.toLowerCase();

    if (COMMANDS.has(command)) {
      return this.#runCommand(command, rest);
    }

    const outcome = evaluate(trimmed);
    if (!outcome.ok) {
      // Erro de avaliação: mensagem inalterada e histórico intacto.
      return { lines: [outcome.message], exitCode: 1, shouldExit: false };
    }

    this.#history.add(trimmed, outcome.text);
    return { lines: [outcome.text], exitCode: 0, shouldExit: false };
  }

  /**
   * @param {string} command
   * @param {string[]} args
   * @returns {SubmitResult}
   */
  #runCommand(command, args) {
    if (command === 'exit' || command === 'quit') {
      return { lines: [], exitCode: 0, shouldExit: true };
    }

    if (command === 'help') {
      return { lines: [...HELP_LINES], exitCode: 0, shouldExit: false };
    }

    // `history` — nunca é registado no histórico de cálculos.
    if (args.length === 0) {
      return {
        lines: renderHistoryLines(this.#history, DEFAULT_HISTORY_LIMIT),
        exitCode: 0,
        shouldExit: false,
      };
    }

    const limit = args.length === 1 ? parsePositiveInteger(args[0]) : undefined;
    if (limit === undefined) {
      return { lines: [HISTORY_USAGE_MESSAGE], exitCode: 2, shouldExit: false };
    }

    return {
      lines: renderHistoryLines(this.#history, limit),
      exitCode: 0,
      shouldExit: false,
    };
  }
}

/**
 * Interpreta o argumento de `history N` como inteiro positivo.
 *
 * @param {string} raw
 * @returns {number | undefined} `undefined` quando o argumento é inválido.
 */
function parsePositiveInteger(raw) {
  if (!/^\d+$/.test(raw)) {
    return undefined;
  }
  const value = Number.parseInt(raw, 10);
  if (!Number.isSafeInteger(value) || value <= 0) {
    return undefined;
  }
  return value;
}
