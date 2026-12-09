/**
 * Dominio da calculadora: operacoes aritmeticas puras.
 *
 * Nao conhece consola, menu nem formatacao. Erros esperados sao devolvidos
 * como codigos estaveis (nunca lancados) para que a camada de apresentacao
 * decida a mensagem a mostrar ao utilizador.
 */

export type Operation = 'add' | 'subtract' | 'multiply' | 'divide';

export type CalculationErrorCode =
  | 'DIVISION_BY_ZERO'
  | 'INVALID_OPERAND'
  | 'UNKNOWN_OPERATION';

export type CalculationResult =
  | { readonly ok: true; readonly value: number }
  | { readonly ok: false; readonly code: CalculationErrorCode };

/** Digitos significativos usados para atenuar erros de virgula flutuante. */
const SIGNIFICANT_DIGITS = 12;

const OPERATIONS: Record<Operation, (left: number, right: number) => number> = {
  add: (left, right) => left + right,
  subtract: (left, right) => left - right,
  multiply: (left, right) => left * right,
  divide: (left, right) => left / right,
};

/**
 * Normaliza o resultado para evitar artefactos como `0.30000000000000004`.
 */
export function roundResult(value: number): number {
  if (!Number.isFinite(value)) {
    return value;
  }
  return Number(value.toPrecision(SIGNIFICANT_DIGITS));
}

export function isDivisionByZero(operation: Operation, right: number): boolean {
  return operation === 'divide' && right === 0;
}

/**
 * Aplica uma operacao aritmetica a dois operandos ja validados.
 */
export function calculate(
  operation: Operation,
  left: number,
  right: number,
): CalculationResult {
  const applyOperation = OPERATIONS[operation];

  if (typeof applyOperation !== 'function') {
    return { ok: false, code: 'UNKNOWN_OPERATION' };
  }

  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    return { ok: false, code: 'INVALID_OPERAND' };
  }

  if (isDivisionByZero(operation, right)) {
    return { ok: false, code: 'DIVISION_BY_ZERO' };
  }

  return { ok: true, value: roundResult(applyOperation(left, right)) };
}
