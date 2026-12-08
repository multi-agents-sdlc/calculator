/**
 * Parsing da linha introduzida no terminal.
 *
 * Devolve sempre dados (nunca lança), incluindo a categoria do erro, para que a
 * sessão possa informar o utilizador e continuar à espera de novo comando.
 */

import { findOperation, normalizeToken, type OperationId } from '../domain/operations.js';
import { cliError, type CliError } from './errors.js';
import { EXIT_COMMANDS, HELP_COMMANDS } from './messages.js';

export type ParsedCommand =
  | { readonly kind: 'exit' }
  | { readonly kind: 'help' }
  | { readonly kind: 'error'; readonly error: CliError }
  | {
      readonly kind: 'calculate';
      readonly operation: OperationId;
      readonly operands: readonly [number, number];
    };

const EXIT_TOKENS = new Set<string>(EXIT_COMMANDS);
const HELP_TOKENS = new Set<string>([...HELP_COMMANDS, '?', 'menu', 'opcoes']);

/** Aceita inteiros/decimais com sinal, com ponto ou vírgula decimal. */
const NUMBER_PATTERN = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;

const EXPECTED_OPERANDS = 2;

function parseOperand(token: string): number | null {
  if (!NUMBER_PATTERN.test(token)) return null;
  const value = Number(token.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

export function parseCommand(raw: string): ParsedCommand {
  const trimmed = raw.trim();

  if (trimmed === '') {
    return { kind: 'error', error: cliError('EMPTY_INPUT') };
  }

  const [head, ...rest] = trimmed.split(/\s+/);
  const keyword = normalizeToken(head ?? '');

  if (EXIT_TOKENS.has(keyword)) {
    return { kind: 'exit' };
  }

  if (HELP_TOKENS.has(keyword)) {
    return { kind: 'help' };
  }

  const operation = findOperation(keyword);
  if (!operation) {
    return { kind: 'error', error: cliError('UNKNOWN_COMMAND', { token: head }) };
  }

  if (rest.length < EXPECTED_OPERANDS) {
    return { kind: 'error', error: cliError('MISSING_ARGUMENTS', { operation: operation.id }) };
  }

  if (rest.length > EXPECTED_OPERANDS) {
    return {
      kind: 'error',
      error: cliError('TOO_MANY_ARGUMENTS', { operation: operation.id, token: rest[EXPECTED_OPERANDS] }),
    };
  }

  const operands: number[] = [];
  for (const token of rest) {
    const value = parseOperand(token);
    if (value === null) {
      return {
        kind: 'error',
        error: cliError('INVALID_OPERAND', { operation: operation.id, token }),
      };
    }
    operands.push(value);
  }

  return {
    kind: 'calculate',
    operation: operation.id,
    operands: [operands[0] as number, operands[1] as number],
  };
}
