import { EvaluationError, evaluateExpression } from './evaluator.js';
import { createHistoryStore } from './history-store.js';
import {
  DEFAULT_DISPLAY_LIMIT,
  DEFAULT_MAX_EXPRESSION_WIDTH,
  formatHistory,
} from './history-format.js';
import { formatNumber } from './number-format.js';

export const HISTORY_USAGE_MESSAGE = 'Utilização: history [N], onde N é um inteiro positivo.';

export const HELP_TEXT = [
  'Comandos disponíveis:',
  '  <expressão>   avalia a expressão aritmética (ex.: 2+3, (10-4)/3)',
  '  history       lista os cálculos desta sessão (até 20 entradas)',
  '  history N     lista as N entradas mais recentes',
  '  help          mostra esta ajuda',
  '  exit          termina a sessão',
].join('\n');

const EXIT_COMMANDS = new Set(['exit', 'quit']);
const HELP_COMMANDS = new Set(['help', '?']);
const POSITIVE_INTEGER_PATTERN = /^\d+$/;

/**
 * Cria uma sessão interactiva da calculadora.
 *
 * O histórico vive apenas em memória: cada sessão começa vazia e nada é
 * partilhado entre execuções. `run()` devolve sempre `{ output, exitCode }`
 * (mais `done: true` quando a sessão deve terminar).
 */
export function createSession(options = {}) {
  const history = options.history ?? createHistoryStore();
  const displayLimit = options.displayLimit ?? DEFAULT_DISPLAY_LIMIT;
  const maxExpressionWidth = options.maxExpressionWidth ?? DEFAULT_MAX_EXPRESSION_WIDTH;

  function listHistory(limit) {
    const output = formatHistory(history.all(), {
      displayLimit: limit ?? displayLimit,
      maxExpressionWidth,
    });
    return { output, exitCode: 0 };
  }

  function runHistoryCommand(argument) {
    if (argument === undefined) return listHistory();
    if (!POSITIVE_INTEGER_PATTERN.test(argument) || Number(argument) < 1) {
      return { output: HISTORY_USAGE_MESSAGE, exitCode: 2 };
    }
    return listHistory(Number(argument));
  }

  return {
    history,
    run(input) {
      const trimmed = typeof input === 'string' ? input.trim() : '';
      if (trimmed === '') return { output: '', exitCode: 0 };

      const [command, ...rest] = trimmed.split(/\s+/);

      if (command === 'history') {
        if (rest.length > 1) return { output: HISTORY_USAGE_MESSAGE, exitCode: 2 };
        return runHistoryCommand(rest[0]);
      }

      if (HELP_COMMANDS.has(command)) return { output: HELP_TEXT, exitCode: 0 };

      if (EXIT_COMMANDS.has(command)) return { output: '', exitCode: 0, done: true };

      try {
        const value = evaluateExpression(trimmed);
        const result = formatNumber(value);
        history.add({ expression: trimmed, result });
        return { output: result, exitCode: 0 };
      } catch (error) {
        if (error instanceof EvaluationError) return { output: error.message, exitCode: 1 };
        throw error;
      }
    },
  };
}
