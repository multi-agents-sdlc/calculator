/**
 * Textos apresentados no terminal.
 *
 * Centralizados para garantir mensagens consistentes (menu, erros e despedida).
 */

import { EXIT_COMMANDS, HELP_COMMANDS } from './commands.js';
import { OPERATIONS } from '../application/evaluate.js';

export const EMPTY_INPUT_MESSAGE =
  'Entrada vazia. Escreva uma operação (ex.: "soma 2 3"), "ajuda" para ver o menu ou "sair" para terminar.';

export const GOODBYE_MESSAGE = 'Até à próxima! Sessão terminada.';

/**
 * Constrói o menu de ajuda com operações, sintaxe e comando de encerramento.
 *
 * @param {ReadonlyArray<{ name: string, summary: string }>} [operations]
 * @returns {string}
 */
export function buildHelpText(operations = OPERATIONS) {
  const nameWidth = Math.max(...operations.map((operation) => operation.name.length), HELP_COMMANDS[0].length);
  const pad = (text) => text.padEnd(nameWidth, ' ');
  const [helpCommand, ...helpAliases] = HELP_COMMANDS;
  const [exitCommand, ...exitAliases] = EXIT_COMMANDS;

  const operationLines = operations.map(
    (operation) => `  ${pad(operation.name)}  ${operation.summary}   (ex.: ${operation.name} 2 3)`,
  );

  return [
    'Calculadora — comandos disponíveis',
    'Sintaxe: <operacao> <operando1> <operando2>',
    '',
    'Operações:',
    ...operationLines,
    '',
    'Sessão:',
    `  ${pad(helpCommand)}  mostra este menu   (alias: ${helpAliases.join(', ')})`,
    `  ${pad(exitCommand)}  encerra a sessão   (alias: ${exitAliases.join(', ')})`,
    '',
    'Cada cálculo devolve o resultado e a aplicação fica pronta para o próximo comando.',
  ].join('\n');
}

export const HELP_TEXT = buildHelpText();

/**
 * Formata a linha de resultado de um cálculo.
 *
 * @param {{ name: string, args?: ReadonlyArray<string> }} command
 * @param {unknown} result
 * @returns {string}
 */
export function formatResult(command, result) {
  return `Resultado: ${result}`;
}

/**
 * Formata um erro de forma clara, sem expor detalhes internos.
 *
 * @param {unknown} error
 * @returns {string}
 */
export function formatError(error) {
  const message =
    error instanceof Error && typeof error.message === 'string' && error.message.trim() !== ''
      ? error.message.trim()
      : 'Não foi possível executar o comando.';

  return `Erro: ${message}`;
}
