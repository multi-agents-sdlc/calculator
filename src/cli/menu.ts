import { OPERATIONS } from '../domain/operations.js';
import type { Operation } from '../domain/operations.js';

/** Prompt apresentado na leitura de cada escolha do menu. */
export const PROMPT = '> ';

export const EXIT_COMMANDS: readonly string[] = ['s', 'sair', 'exit', 'quit', 'q'];
export const HELP_COMMANDS: readonly string[] = ['a', 'ajuda', 'help', '?'];

export const EXIT_MESSAGE = 'A encerrar a calculadora. Até breve!';
export const EOF_MESSAGE = 'Entrada encerrada (EOF). A encerrar a calculadora.';
export const CANCELLED_MESSAGE = 'Cálculo cancelado. Regressando ao menu.';

function normalize(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isExitCommand(raw: string): boolean {
  return EXIT_COMMANDS.includes(normalize(raw));
}

export function isHelpCommand(raw: string): boolean {
  return HELP_COMMANDS.includes(normalize(raw));
}

export function describeOperation(operation: Operation): string {
  return operation.arity === 1
    ? `${operation.label} (${operation.symbol}x)`
    : `${operation.label} (a ${operation.symbol} b)`;
}

/**
 * Menu numerado com as operações disponíveis e os comandos de ajuda e saída.
 */
export function renderMenu(): string {
  const lines: string[] = ['Operações disponíveis:'];

  OPERATIONS.forEach((operation, index) => {
    lines.push(`  ${index + 1}) ${describeOperation(operation)}`);
  });

  lines.push(
    '',
    'Comandos:',
    '  a) ajuda - mostrar as operações e os comandos disponíveis',
    '  s) sair  - encerrar a aplicação',
    '',
    `Escolha uma opção (1-${OPERATIONS.length}) ou um comando (a/s):`,
  );

  return lines.join('\n');
}

export function renderBanner(): string {
  return ['Calculadora', '===========', '', renderMenu()].join('\n');
}

export function renderHelp(): string {
  const lines: string[] = ['Ajuda', '-----', '', 'Operações:'];

  OPERATIONS.forEach((operation, index) => {
    lines.push(`  ${index + 1}. ${describeOperation(operation)}`);
  });

  lines.push(
    '',
    'Comandos:',
    '  a, ajuda, help, ?  - mostrar esta ajuda',
    '  s, sair, exit, q   - encerrar a aplicação e devolver o código de saída 0',
    '',
    'Introduza o número da operação para calcular ou "s" para sair.',
  );

  return lines.join('\n');
}

export type Selection =
  | { readonly ok: true; readonly operation: Operation }
  | { readonly ok: false; readonly message: string };

/**
 * Interpreta a escolha do menu: número de operação válido.
 * Devolve sempre uma mensagem clara quando a escolha é inválida.
 */
export function parseSelection(raw: string): Selection {
  const choice = normalize(raw);

  if (choice === '') {
    return {
      ok: false,
      message: `Erro: nenhuma opção indicada. Introduza um número entre 1 e ${OPERATIONS.length}, "a" para ajuda ou "s" para sair.`,
    };
  }

  if (!/^\d+$/.test(choice)) {
    return {
      ok: false,
      message: `Erro: "${raw.trim()}" não é uma opção válida. Introduza um número entre 1 e ${OPERATIONS.length}, "a" para ajuda ou "s" para sair.`,
    };
  }

  const index = Number.parseInt(choice, 10);
  const operation = OPERATIONS[index - 1];

  if (operation === undefined) {
    return {
      ok: false,
      message: `Erro: a opção ${index} não existe. Escolha um número entre 1 e ${OPERATIONS.length}.`,
    };
  }

  return { ok: true, operation };
}
