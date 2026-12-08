/**
 * Caso de uso: executar um cálculo a partir dos valores introduzidos pelo
 * utilizador.
 *
 * Ordem de validação (contrato observável):
 * 1. operando A;
 * 2. operando B;
 * 3. operação selecionada;
 * 4. divisor diferente de zero.
 *
 * A primeira falha interrompe o fluxo: o núcleo de cálculo nunca é invocado com
 * valores indefinidos e nenhum resultado é devolvido em caso de erro.
 */

import {
  type Decimal,
  DivisionByZeroError,
  formatDecimal,
  MAX_RESULT_DECIMAL_PLACES,
} from "../domain/decimal";
import { type OperandErrorCode, type OperandSlot, parseOperand } from "../domain/operand";
import { applyOperation, type Operation, OPERATIONS, parseOperation } from "../domain/operations";

export const DIVISION_BY_ZERO_MESSAGE = "Divisão por zero";

export type CalculationField = "operandA" | "operandB" | "operation";

export interface CalculateInput {
  readonly operandA: string;
  readonly operandB: string;
  readonly operation: string;
}

export type CalculationError =
  | {
      readonly code: "INVALID_OPERAND";
      readonly field: "operandA" | "operandB";
      readonly slot: OperandSlot;
      readonly reason: OperandErrorCode;
      readonly message: string;
    }
  | { readonly code: "DIVISION_BY_ZERO"; readonly field: "operandB"; readonly message: string }
  | { readonly code: "UNKNOWN_OPERATION"; readonly field: "operation"; readonly message: string };

export interface CalculationSuccess {
  readonly ok: true;
  readonly operation: Operation;
  readonly value: Decimal;
  /** Resultado pronto a apresentar, sem casas decimais supérfluas. */
  readonly formatted: string;
}

export interface CalculationFailure {
  readonly ok: false;
  readonly error: CalculationError;
}

export type CalculationResult = CalculationSuccess | CalculationFailure;

export interface CalculateOptions {
  readonly decimalPlaces?: number;
}

function invalidOperand(field: "operandA" | "operandB", error: { slot: OperandSlot; code: OperandErrorCode; message: string }): CalculationFailure {
  return {
    ok: false,
    error: {
      code: "INVALID_OPERAND",
      field,
      slot: error.slot,
      reason: error.code,
      message: error.message,
    },
  };
}

export function calculate(input: CalculateInput, options: CalculateOptions = {}): CalculationResult {
  const operandA = parseOperand(input.operandA, "A");
  if (!operandA.ok) {
    return invalidOperand("operandA", operandA.error);
  }

  const operandB = parseOperand(input.operandB, "B");
  if (!operandB.ok) {
    return invalidOperand("operandB", operandB.error);
  }

  const operation = parseOperation(input.operation);
  if (operation === null) {
    return {
      ok: false,
      error: {
        code: "UNKNOWN_OPERATION",
        field: "operation",
        message: `Operação inválida: escolhe uma de ${OPERATIONS.join(", ")}.`,
      },
    };
  }

  try {
    const value = applyOperation(operation, operandA.value, operandB.value, options);

    return { ok: true, operation, value, formatted: formatDecimal(value) };
  } catch (error) {
    if (error instanceof DivisionByZeroError) {
      return {
        ok: false,
        error: { code: "DIVISION_BY_ZERO", field: "operandB", message: DIVISION_BY_ZERO_MESSAGE },
      };
    }

    throw error;
  }
}

export { MAX_RESULT_DECIMAL_PLACES };
