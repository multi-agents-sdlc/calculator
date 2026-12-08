import { OPERATIONS } from './operations.js';
import { EXIT_COMMANDS, HELP_COMMANDS } from './parser.js';

const TITLE = 'Calculadora de terminal — menu principal';

export const SYNTAX_LINE = 'Sintaxe: <operacao> <operando1> <operando2>';
export const EXAMPLE_LINE = 'Exemplo: soma 2 3';
export const NUMBERS_LINE =
  'Números: inteiros ou decimais, com ponto ou vírgula, e sinal opcional (ex.: 2, -3.5, 0,25).';
export const SESSION_COMMANDS_TITLE = 'Comandos da sessão:';

/**
 * Comandos canónicos listados como operações disponíveis.
 *
 * Derivado do registo de operações: o menu nunca pode anunciar uma operação
 * que a aplicação não saiba executar.
 *
 * @param {ReadonlyArray<{ name: string }>} [operations]
 * @returns {string[]}
 */
export function listMenuCommands(operations = OPERATIONS) {
  return operations.map((operation) => operation.name);
}

/**
 * Linhas do bloco "Operações disponíveis", já alinhadas em colunas.
 *
 * @param {ReadonlyArray<object>} operations
 * @returns {string[]}
 */
function formatOperationLines(operations) {
  const rows = operations.map((operation) => ({
    label: `${operation.name} ${operation.syntax}`.trim(),
    description: operation.description,
    aliases: operation.aliases.filter((alias) => alias !== operation.name).join(', '),
  }));

  const labelWidth = Math.max(...rows.map((row) => row.label.length));
  const descriptionWidth = Math.max(...rows.map((row) => row.description.length));

  return rows.map(
    (row) =>
      `  ${padEnd(row.label, labelWidth)}  ${padEnd(row.description, descriptionWidth)}  (alias: ${row.aliases})`,
  );
}

/**
 * Constrói o texto completo do menu principal (operações, sintaxe e
 * comandos da sessão), pronto a escrever no terminal.
 *
 * @param {ReadonlyArray<object>} [operations]
 * @returns {string}
 */
export function formatMenu(operations = OPERATIONS) {
  const lines = [
    TITLE,
    '',
    'Operações disponíveis:',
    ...formatOperationLines(operations),
    '',
    SYNTAX_LINE,
    EXAMPLE_LINE,
    NUMBERS_LINE,
    '',
    SESSION_COMMANDS_TITLE,
    `  ${HELP_COMMANDS.join(', ')} — mostra novamente este menu`,
    `  ${EXIT_COMMANDS.join(', ')} — encerra a aplicação`,
  ];
  return lines.join('\n');
}

/**
 * @param {string} value
 * @param {number} width
 * @returns {string}
 */
function padEnd(value, width) {
  return value.length >= width ? value : value + ' '.repeat(width - value.length);
}
