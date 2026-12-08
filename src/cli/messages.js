/**
 * Textos apresentados no terminal.
 *
 * Centralizados para que os testes possam validar a saída sem duplicar strings
 * e para manter a linguagem da interface consistente.
 */

import { formatNumber } from '../domain/calculator.js';

export const WELCOME = 'Calculadora — sessão interativa';

export const FAREWELL = 'Sessão terminada. Até à próxima!';

export const EMPTY_INPUT =
  "Entrada vazia: introduz um comando (escreve 'ajuda' para ver as opções).";

export const UNEXPECTED_ERROR =
  "Erro inesperado ao calcular. A sessão continua ativa (escreve 'ajuda' para ver as opções).";

export const PROMPT = '> ';

/** Comando de encerramento documentado no menu. */
export const EXIT_COMMAND = 'sair';

/** Comando de ajuda documentado no menu. */
export const HELP_COMMAND = 'ajuda';

const SYNTAX = Object.freeze({
  soma: 'soma <a> <b>',
  subtracao: 'subtracao <a> <b>',
  multiplicacao: 'multiplicacao <a> <b>',
  divisao: 'divisao <a> <b>',
});

const ALIASES = Object.freeze({
  soma: 'add | +',
  subtracao: 'sub | -',
  multiplicacao: 'mult | *',
  divisao: 'div | /',
});

const DESCRIPTIONS = Object.freeze({
  soma: 'soma dois números',
  subtracao: 'subtrai o segundo ao primeiro',
  multiplicacao: 'multiplica dois números',
  divisao: 'divide o primeiro pelo segundo (divisor != 0)',
});

const COLUMN_A = 26;
const COLUMN_B = 14;

const row = (left, middle, right) =>
  `  ${left.padEnd(COLUMN_A)}${middle.padEnd(COLUMN_B)}${right}`;

/**
 * Menu principal: sintaxe esperada, aliases e comando de encerramento.
 */
export const MENU = [
  'Comandos disponíveis:',
  row('COMANDO', 'ALIASES', 'DESCRIÇÃO'),
  ...Object.keys(SYNTAX).map((name) => row(SYNTAX[name], ALIASES[name], DESCRIPTIONS[name])),
  row(HELP_COMMAND, 'help | ?', 'mostra este menu'),
  row(EXIT_COMMAND, 'exit | quit', 'encerra a aplicação'),
  'Exemplo: soma 2 3',
].join('\n');

/**
 * @param {{ reason: string, command?: string, operation?: string, expected?: number, received?: number, operand?: string }} parsed
 * @returns {string} mensagem de erro objetiva para comandos/operandos inválidos
 */
export function describeInvalid(parsed) {
  switch (parsed.reason) {
    case 'unknown_command':
      return `Comando inválido: "${parsed.command}". Escreve '${HELP_COMMAND}' para ver os comandos disponíveis.`;
    case 'invalid_arity':
      return `Número de operandos inválido para "${parsed.operation}": esperados ${parsed.expected}, recebidos ${parsed.received}.`;
    case 'invalid_operand':
      return `Operando inválido: "${parsed.operand}". Os operandos devem ser números (ex.: 12, -3.5).`;
    default:
      return `Entrada inválida. Escreve '${HELP_COMMAND}' para ver os comandos disponíveis.`;
  }
}

/** @param {number} value */
export function describeResult(value) {
  return `Resultado: ${formatNumber(value)}`;
}

/** @param {Error} error */
export function describeError(error) {
  return `Erro: ${error.message}`;
}
