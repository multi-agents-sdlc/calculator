/**
 * Erros de domínio do cálculo.
 *
 * Os erros são valores (não exceções) para que a camada de apresentação possa
 * decidir como mostrar a falha sem `try/catch` a envolver a operação.
 */

/** Posição do operando que falhou a validação. */
export type OperandKey = 'operandA' | 'operandB';

export const DIVISION_BY_ZERO_CODE = 'DIVISION_BY_ZERO' as const;
export const DIVISION_BY_ZERO_MESSAGE = 'Divisão por zero' as const;

export const INVALID_OPERAND_CODE = 'INVALID_OPERAND' as const;

/** Erro de domínio: o divisor é zero (nenhum resultado numérico é produzido). */
export interface DivisionByZeroError {
  readonly code: typeof DIVISION_BY_ZERO_CODE;
  readonly message: typeof DIVISION_BY_ZERO_MESSAGE;
}

/** Erro de validação: o operando está vazio ou não é um número válido. */
export interface InvalidOperandError {
  readonly code: typeof INVALID_OPERAND_CODE;
  readonly message: string;
  readonly operand: OperandKey;
  /** Texto original introduzido pelo utilizador (preservado para contexto). */
  readonly input: string;
}

export type CalculationError = DivisionByZeroError | InvalidOperandError;

export function divisionByZeroError(): DivisionByZeroError {
  return { code: DIVISION_BY_ZERO_CODE, message: DIVISION_BY_ZERO_MESSAGE };
}

export function invalidOperandError(operand: OperandKey, input: string): InvalidOperandError {
  const label = operand === 'operandA' ? 'A' : 'B';
  const shown = input.trim().length === 0 ? '(vazio)' : `"${input.trim()}"`;
  return {
    code: INVALID_OPERAND_CODE,
    operand,
    input,
    message: `Operando ${label} inválido: ${shown} não é um número válido.`,
  };
}

export function isDivisionByZeroError(error: CalculationError): error is DivisionByZeroError {
  return error.code === DIVISION_BY_ZERO_CODE;
}

export function isInvalidOperandError(error: CalculationError): error is InvalidOperandError {
  return error.code === INVALID_OPERAND_CODE;
}
