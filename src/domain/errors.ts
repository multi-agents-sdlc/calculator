/**
 * Erros de domínio do núcleo de cálculo.
 *
 * A camada de consola (subtask seguinte) consome apenas o `code` estável para
 * decidir a mensagem apresentada ao utilizador, mantendo o domínio livre de
 * qualquer detalhe de apresentação.
 */

/** Códigos de erro estáveis do domínio da calculadora. */
export type CalculatorErrorCode = 'DIVISION_BY_ZERO' | 'INVALID_OPERAND';

/** Base de todos os erros de domínio da calculadora. */
export class CalculatorError extends Error {
  readonly code: CalculatorErrorCode;

  constructor(code: CalculatorErrorCode, message: string) {
    super(message);
    this.name = 'CalculatorError';
    this.code = code;
    // Preserva `instanceof` quando o código é transpilado para ES5.
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Lançado quando o divisor de uma divisão é zero (nunca devolve Infinity/NaN). */
export class DivisionByZeroError extends CalculatorError {
  /** Divisor que originou o erro (útil para logging/diagnóstico). */
  readonly divisor: number;

  constructor(divisor: number) {
    super('DIVISION_BY_ZERO', 'Divisão por zero não é permitida.');
    this.name = 'DivisionByZeroError';
    this.divisor = divisor;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Lançado quando um operando não respeita o contrato do módulo:
 * tem de ser um `number` finito (double precision).
 */
export class InvalidOperandError extends CalculatorError {
  /** Identificador do operando inválido (`"left"`, `"right"` ou `"result"`). */
  readonly operand: string;
  /** Valor recebido, preservado para diagnóstico. */
  readonly value: unknown;

  constructor(operand: string, value: unknown) {
    super(
      'INVALID_OPERAND',
      `O operando "${operand}" tem de ser um número finito.`,
    );
    this.name = 'InvalidOperandError';
    this.operand = operand;
    this.value = value;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Type guard para qualquer erro de domínio da calculadora. */
export function isCalculatorError(error: unknown): error is CalculatorError {
  return error instanceof CalculatorError;
}

/** Type guard para o erro de divisão por zero. */
export function isDivisionByZeroError(
  error: unknown,
): error is DivisionByZeroError {
  return error instanceof DivisionByZeroError;
}

/** Type guard para o erro de operando inválido. */
export function isInvalidOperandError(
  error: unknown,
): error is InvalidOperandError {
  return error instanceof InvalidOperandError;
}
