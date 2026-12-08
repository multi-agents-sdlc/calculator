import {
  InvalidOperandError,
  OperandCountMismatchError,
  UnrepresentableResultError,
  UnknownOperationError,
} from './errors.js';
import { findOperation } from './operations.js';
import type { Operation } from './operations.js';

export interface CalculationResult {
  readonly operation: Operation;
  readonly operands: readonly number[];
  readonly value: number;
}

/**
 * Caso de uso puro: valida a operação, os operandos e devolve o resultado.
 *
 * Não guarda estado — cada cálculo é independente, o que permite repetir
 * cálculos dentro da mesma sessão sem efeitos colaterais.
 */
export function calculate(
  operationId: string,
  rawOperands: readonly number[],
): CalculationResult {
  const operation = findOperation(operationId);

  if (operation === undefined) {
    throw new UnknownOperationError(`Erro: a operação "${operationId}" não existe.`);
  }

  if (rawOperands.length !== operation.arity) {
    throw new OperandCountMismatchError(
      `Erro: a operação "${operation.label}" requer ${operation.arity} operando(s) e foram fornecidos ${rawOperands.length}.`,
    );
  }

  const operands = rawOperands.map((operand, index) => {
    if (typeof operand !== 'number' || !Number.isFinite(operand)) {
      throw new InvalidOperandError(
        `Erro: o operando ${index + 1} ("${String(operand)}") não é um número válido.`,
      );
    }
    return operand;
  });

  const value = operation.evaluate(operands);

  if (!Number.isFinite(value)) {
    throw new UnrepresentableResultError(
      `Erro: o resultado da operação "${operation.label}" não é representável.`,
    );
  }

  return { operation, operands, value };
}
