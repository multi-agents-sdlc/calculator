/**
 * Erros de domínio da calculadora.
 *
 * Os consumidores (UI, CLI, API) distinguem os cenários de falha pelo `code`
 * estável, nunca pela mensagem, para que a tradução/apresentação seja livre.
 */

export type CalculationErrorCode =
  | 'INVALID_OPERAND'
  | 'DIVISION_BY_ZERO'
  | 'UNSUPPORTED_OPERATOR';

export class CalculationError extends Error {
  readonly code: CalculationErrorCode;

  constructor(code: CalculationErrorCode, message: string) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

/** Operando vazio, não numérico ou com formato inválido. */
export class InvalidOperandError extends CalculationError {
  readonly operand: string;
  readonly reason: string;

  constructor(operand: string, reason: string) {
    super('INVALID_OPERAND', `Operando inválido "${operand}": ${reason}.`);
    this.operand = operand;
    this.reason = reason;
  }
}

/** O divisor de uma divisão é zero — não existe resultado numérico. */
export class DivisionByZeroError extends CalculationError {
  constructor(message = 'Divisão por zero: o divisor não pode ser 0.') {
    super('DIVISION_BY_ZERO', message);
  }
}

/** Operador recebido fora do conjunto suportado. */
export class UnsupportedOperatorError extends CalculationError {
  readonly operator: string;

  constructor(operator: string) {
    super('UNSUPPORTED_OPERATOR', `Operador não suportado: "${operator}".`);
    this.operator = operator;
  }
}
