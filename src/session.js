/**
 * Sessão interativa da calculadora.
 *
 * `execute()` é a fronteira de transporte: recebe uma linha submetida pelo
 * utilizador e devolve linhas para os canais habituais da CLI, o código de saída
 * do comando e se a sessão deve terminar. Erros de comando nunca interrompem a
 * sessão — apenas produzem saída no canal de erro e um código de saída não nulo.
 */

import { EvaluationError, evaluateExpression } from './evaluator.js';
import {
  CalculationHistory,
  HISTORY_USAGE_EXIT_CODE,
  formatHistoryEntries,
  parseHistoryArguments,
} from './history.js';

export const HELP_LINES = [
  'Comandos disponíveis:',
  '  <expressão>    avalia uma expressão aritmética, ex.: 2+3',
  '  history        lista os cálculos da sessão ativa (20 mais recentes)',
  '  history N      lista os N cálculos mais recentes da sessão ativa',
  '  help           mostra esta ajuda',
  '  exit           termina a sessão',
];

const SUCCESS_EXIT_CODE = 0;
const COMMAND_ERROR_EXIT_CODE = 1;

/**
 * @typedef {object} CommandResult
 * @property {string[]} stdout linhas para o canal de saída
 * @property {string[]} stderr linhas para o canal de erro
 * @property {number} exitCode código de saída do comando processado
 * @property {boolean} shouldExit indica se a sessão deve terminar
 */

function success(stdout = []) {
  return { stdout, stderr: [], exitCode: SUCCESS_EXIT_CODE, shouldExit: false };
}

function failure(stderr, exitCode = COMMAND_ERROR_EXIT_CODE) {
  return { stdout: [], stderr, exitCode, shouldExit: false };
}

export class CalculatorSession {
  #history;
  #evaluate;

  /**
   * @param {{ evaluate?: (expression: string) => string, history?: CalculationHistory }} [options]
   */
  constructor({ evaluate = evaluateExpression, history = new CalculationHistory() } = {}) {
    this.#evaluate = evaluate;
    this.#history = history;
  }

  /** @returns {number} número de cálculos registados na sessão */
  get historySize() {
    return this.#history.size;
  }

  /** @returns {import('./history.js').HistoryEntry[]} histórico da sessão (cópia) */
  historyEntries() {
    return this.#history.entries();
  }

  /**
   * Processa uma linha submetida na sessão interativa.
   *
   * @param {string} input linha submetida pelo utilizador
   * @returns {CommandResult}
   */
  execute(input) {
    const line = typeof input === 'string' ? input.trim() : '';

    if (line === '') {
      return success();
    }

    const tokens = line.split(/\s+/);
    const command = tokens[0].toLowerCase();

    if (command === 'history') {
      return this.#runHistory(tokens.slice(1));
    }

    if (command === 'help') {
      return success(HELP_LINES.slice());
    }

    if (command === 'exit' || command === 'quit') {
      return { stdout: [], stderr: [], exitCode: SUCCESS_EXIT_CODE, shouldExit: true };
    }

    return this.#runCalculation(line);
  }

  #runHistory(args) {
    const parsed = parseHistoryArguments(args);

    if (!parsed.ok) {
      return failure([parsed.error], HISTORY_USAGE_EXIT_CODE);
    }

    const total = this.#history.size;
    const entries = this.#history.recent(parsed.limit);

    return success(formatHistoryEntries(entries, total));
  }

  #runCalculation(expression) {
    try {
      const result = this.#evaluate(expression);
      this.#history.add(expression, result);
      return success([result]);
    } catch (error) {
      if (error instanceof EvaluationError) {
        return failure([error.message]);
      }
      throw error;
    }
  }
}

/**
 * Corre a sessão interativa, mantendo o prompt disponível depois de cada erro.
 *
 * @param {{
 *   input?: NodeJS.ReadableStream,
 *   output?: NodeJS.WritableStream,
 *   error?: NodeJS.WritableStream,
 *   prompt?: string,
 * }} [options]
 * @returns {Promise<number>} código de saída da última interação
 */
export async function runInteractiveSession({
  input = process.stdin,
  output = process.stdout,
  error = process.stderr,
  prompt = '> ',
} = {}) {
  const { createInterface } = await import('node:readline');
  const session = new CalculatorSession();
  const rl = createInterface({ input, output, prompt, terminal: false });

  let lastExitCode = 0;

  return new Promise((resolve) => {
    rl.on('line', (line) => {
      const result = session.execute(line);

      for (const text of result.stdout) {
        output.write(`${text}\n`);
      }
      for (const text of result.stderr) {
        error.write(`${text}\n`);
      }

      lastExitCode = result.exitCode;

      if (result.shouldExit) {
        rl.close();
        return;
      }

      rl.prompt();
    });

    rl.on('close', () => {
      output.write('\n');
      resolve(lastExitCode);
    });

    rl.prompt();
  });
}
