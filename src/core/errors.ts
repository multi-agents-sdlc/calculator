/**
 * Erros tipados do núcleo de cálculo.
 *
 * A interface não deve inspecionar mensagens de texto para decidir o que
 * mostrar: cada erro expõe um `code` estável (contrato) e uma mensagem em
 * português pronta a apresentar ao utilizador.
 */

export type CalculatorErrorCode =
  | 'INVALID_OPERAND'
  | 'DIVISION_BY_ZERO'
  | 'UNSUPPORTED_OPERATION'
  | 'INVALID_RESULT';

/** Posição do operando numa operação binária. */
export type OperandPosition = 'left' | 'right';

/** Rótulo apresentável de cada operando (usado nas mensagens de validação). */
export const OPERAND_LABELS: Readonly<Record<OperandPosition, string>> = {
  left: 'primeiro operando',
  right: 'segundo operando',
};

/** Base comum a todos os erros de domínio da calculadora. */
export class CalculatorError extends Error {
  readonly code: CalculatorErrorCode;

  constructor(code: CalculatorErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = 'CalculatorError';
  }
}

/** Motivo pelo qual um operando foi rejeitado. */
export type InvalidOperandReason = 'EMPTY' | 'NOT_A_NUMBER';

/** Operando ausente ou não numérico. Identifica sempre qual dos operandos falhou. */
export class InvalidOperandError extends CalculatorError {
  readonly operand: OperandPosition;
  readonly rawValue: string;
  readonly reason: InvalidOperandReason;

  constructor(operand: OperandPosition, rawValue: string, reason: InvalidOperandReason) {
    super('INVALID_OPERAND', buildInvalidOperandMessage(operand, rawValue, reason));
    this.name = 'InvalidOperandError';
    this.operand = operand;
    this.rawValue = rawValue;
    this.reason = reason;
  }
}

/** Divisão por zero (o resultado numérico não existe). */
export class DivisionByZeroError extends CalculatorError {
  constructor() {
    super('DIVISION_BY_ZERO', 'Divisão por zero');
    this.name = 'DivisionByZeroError';
  }
}

/** Operador não suportado pelo núcleo de cálculo. */
export class UnsupportedOperationError extends CalculatorError {
  readonly operator: string;

  constructor(operator: string) {
    super('UNSUPPORTED_OPERATION', `Operação não suportada: "${operator}"`);
    this.name = 'UnsupportedOperationError';
    this.operator = operator;
  }
}

function buildInvalidOperandMessage(
  operand: OperandPosition,
  rawValue: string,
  reason: InvalidOperandReason,
): string {
  const label = OPERAND_LABELS[operand];
  const trimmed = rawValue.trim();

  if (reason === 'EMPTY') {
    return `Operando inválido: o ${label} é obrigatório.`;
  }

  return `Operando inválido: o ${label} deve ser um número (recebido: "${trimmed}").`;
}
