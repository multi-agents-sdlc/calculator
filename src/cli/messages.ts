/**
 * Catálogo central de mensagens do terminal.
 *
 * Toda a comunicação com o utilizador (menu, resultados, erros e despedida)
 * passa por aqui, garantindo mensagens consistentes e testáveis.
 */

import { OPERATIONS, getOperation, type OperationId } from '../domain/operations.js';
import type { CliError } from './errors.js';

export const PROMPT = '> ';
export const FAREWELL = 'Até breve! Sessão terminada.';
export const END_OF_INPUT = 'Entrada terminada. Sessão encerrada.';

export const GENERIC_SYNTAX = '<operacao> <operando1> <operando2>';
export const GENERIC_EXAMPLE = 'soma 2 3';

export const HELP_COMMANDS = ['ajuda', 'help'] as const;
export const EXIT_COMMANDS = ['sair', 'exit', 'quit'] as const;

/** Cabeçalho apresentado no arranque da sessão. */
export function welcome(): string {
  return 'Calculadora de terminal — sessão interactiva.';
}

/** Etiquetas das operações com a sintaxe e um exemplo. */
function operationLines(): string[] {
  const width = Math.max(...OPERATIONS.map((operation) => operation.usage.length));
  return OPERATIONS.map(
    (operation) =>
      `  ${operation.usage.padEnd(width + 2)}ex.: ${operation.example.padEnd(18)}(${operation.symbol})`,
  );
}

/** Menu de ajuda: operações, sintaxe, exemplos e comando de encerramento. */
export function help(): string {
  return [
    'Operações disponíveis:',
    ...operationLines(),
    '',
    'Comandos:',
    '  ajuda | help                            mostra este menu',
    '  sair | exit | quit                      encerra a aplicação',
    '',
    `Sintaxe geral: ${GENERIC_SYNTAX}   (ex.: ${GENERIC_EXAMPLE})`,
    'Os operandos devem ser números, por exemplo: 2, -3.5 ou 0.25.',
    'Os cálculos podem ser repetidos sem reiniciar a aplicação.',
  ].join('\n');
}

function formatNumber(value: number): string {
  const rounded = Number(value.toPrecision(12));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

/** Resultado de um cálculo executado com sucesso. */
export function formatResult(
  operation: OperationId,
  left: number,
  right: number,
  result: number,
): string {
  const definition = getOperation(operation);
  return `Resultado: ${formatNumber(left)} ${definition.symbol} ${formatNumber(right)} = ${formatNumber(result)}`;
}

/** Dica de sintaxe específica da operação, quando conhecida. */
function usageHint(error: CliError): string {
  if (!error.operation) {
    return `Uso: ${GENERIC_SYNTAX} (ex.: ${GENERIC_EXAMPLE}).`;
  }
  const definition = getOperation(error.operation);
  return `Uso: ${definition.usage} (ex.: ${definition.example}).`;
}

function quoted(token: string | undefined): string {
  return token === undefined ? '' : ` "${token}"`;
}

/**
 * Mensagem de erro clara e objectiva: identifica o problema e, quando
 * aplicável, indica a sintaxe correta.
 */
export function formatError(error: CliError): string {
  switch (error.code) {
    case 'EMPTY_INPUT':
      return `Erro: entrada vazia. Introduza uma operação (ex.: ${GENERIC_EXAMPLE}) ou "ajuda" para ver os comandos disponíveis.`;
    case 'UNKNOWN_COMMAND':
      return `Erro: comando desconhecido${quoted(error.token)}. Uso: ${GENERIC_SYNTAX} (ex.: ${GENERIC_EXAMPLE}). Introduza "ajuda" para ver as operações disponíveis.`;
    case 'MISSING_ARGUMENTS':
      return `Erro: faltam operandos. ${usageHint(error)}`;
    case 'TOO_MANY_ARGUMENTS':
      return `Erro: argumentos a mais${quoted(error.token)}. ${usageHint(error)}`;
    case 'INVALID_OPERAND':
      return `Erro: operando inválido${quoted(error.token)}. Os operandos devem ser números (ex.: 2, -3.5, 0.25). ${usageHint(error)}`;
    case 'DIVISION_BY_ZERO':
      return `Erro: divisão por zero não é permitida. ${usageHint(error)}`;
    case 'UNEXPECTED_ERROR':
      return 'Erro: não foi possível processar o comando. A sessão continua activa; tente novamente ou introduza "ajuda".';
  }
}
