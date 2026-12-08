/**
 * Erros de domínio da calculadora.
 *
 * São erros "esperados": a camada de apresentação (CLI) converte-os numa
 * mensagem legível para o utilizador, sem stack trace e sem terminar a sessão.
 */

export type CalculatorErrorCode =
  | 'DIVISION_BY_ZERO'
  | 'INVALID_OPERAND'
  | 'UNKNOWN_OPERATION'
  | 'OPERAND_COUNT_MISMATCH'
  | 'UNREPRESENTABLE_RESULT';

export class CalculatorError extends Error {
  readonly code: CalculatorErrorCode;

  constructor(code: CalculatorErrorCode, message: string) {
    super(message);
    this.name = 'CalculatorError';
    this.code = code;
  }
}

export class DivisionByZeroError extends CalculatorError {
  constructor(message = 'Erro: não é possível dividir por zero.') {
    super('DIVISION_BY_ZERO', message);
    this.name = 'DivisionByZeroError';
  }
}

export class InvalidOperandError extends CalculatorError {
  constructor(message: string) {
    super('INVALID_OPERAND', message);
    this.name = 'InvalidOperandError';
  }
}

export class UnknownOperationError extends CalculatorError {
  constructor(message: string) {
    super('UNKNOWN_OPERATION', message);
    this.name = 'UnknownOperationError';
  }
}

export class OperandCountMismatchError extends CalculatorError {
  constructor(message: string) {
    super('OPERAND_COUNT_MISMATCH', message);
    this.name = 'OperandCountMismatchError';
  }
}

export class UnrepresentableResultError extends CalculatorError {
  constructor(message: string) {
    super('UNREPRESENTABLE_RESULT', message);
    this.name = 'UnrepresentableResultError';
  }
}
