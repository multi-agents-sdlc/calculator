/**
 * Erros de interacção do terminal.
 *
 * O parsing e a sessão produzem `CliError` (dados, não excepções) para que a
 * camada de apresentação decida a mensagem. Assim nenhum erro de utilizador
 * provoca a terminação da sessão.
 */

import { CalculationError, type OperationId } from '../domain/operations.js';

export type CliErrorCode =
  | 'EMPTY_INPUT'
  | 'UNKNOWN_COMMAND'
  | 'MISSING_ARGUMENTS'
  | 'TOO_MANY_ARGUMENTS'
  | 'INVALID_OPERAND'
  | 'DIVISION_BY_ZERO'
  | 'UNEXPECTED_ERROR';

export interface CliError {
  readonly code: CliErrorCode;
  /** Token que originou o erro (comando ou operando), quando aplicável. */
  readonly token?: string;
  /** Operação em causa, para que a mensagem possa indicar a sintaxe correta. */
  readonly operation?: OperationId;
}

export function cliError(code: CliErrorCode, extra: Omit<CliError, 'code'> = {}): CliError {
  return { code, ...extra };
}

/** Traduz um erro de domínio num erro apresentável no terminal. */
export function fromCalculationError(operation: OperationId, error: CalculationError): CliError {
  if (error.code === 'DIVISION_BY_ZERO') {
    return cliError('DIVISION_BY_ZERO', { operation });
  }
  return cliError('INVALID_OPERAND', { operation });
}
