/**
 * Leitura de entrada do terminal: distingue comandos de expressões.
 *
 * Convenção de parsing: o nome do comando é comparado sem distinção de
 * maiúsculas/minúsculas e tem de corresponder a uma palavra completa, para que
 * o comando nunca seja avaliado como expressão aritmética.
 */

/**
 * @typedef {{type: 'history', position: number|null}} HistoryCommand
 * @typedef {{type: 'invalid-history-command'}} InvalidHistoryCommand
 * @typedef {{type: 'expression', expression: string}} ExpressionInput
 * @typedef {{type: 'exit'}} ExitCommand
 * @typedef {HistoryCommand | InvalidHistoryCommand | ExpressionInput | ExitCommand} ParsedInput
 */

const HISTORY_NAME = 'history';
const HISTORY_PATTERN = /^history(?:\s+(\d+))?$/i;
const EXIT_NAMES = new Set(['exit', 'quit']);

/**
 * Indica se o input começa pelo nome do comando de histórico.
 * @param {string} input
 * @returns {boolean}
 */
function startsWithHistoryCommand(input) {
  return /^history(?![a-z0-9_])/i.test(input);
}

/**
 * @param {string} rawInput linha introduzida no terminal
 * @returns {ParsedInput}
 */
export function parseInput(rawInput) {
  const input = String(rawInput ?? '').trim();

  if (EXIT_NAMES.has(input.toLowerCase())) {
    return { type: 'exit' };
  }

  const match = HISTORY_PATTERN.exec(input);

  if (match) {
    return {
      type: 'history',
      position: match[1] === undefined ? null : Number.parseInt(match[1], 10),
    };
  }

  if (startsWithHistoryCommand(input)) {
    return { type: 'invalid-history-command' };
  }

  return { type: 'expression', expression: input };
}

/**
 * Nome canónico do comando de consulta de histórico.
 */
export const HISTORY_COMMAND_NAME = HISTORY_NAME;
