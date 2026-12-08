/**
 * Estado da calculadora independente de framework.
 *
 * Concentra o que a interface precisa de saber: valores introduzidos, operação
 * selecionada, resultado e mensagens de erro por campo.
 *
 * Invariantes:
 * - Uma confirmação (`submit`) executa o cálculo — não há passos intermédios.
 * - Quando a validação falha, `result` é `null`: nunca fica um resultado
 *   numérico residual de um cálculo anterior.
 * - O erro identifica sempre o campo responsável (`operandA`, `operandB` ou
 *   `operation`).
 */

import {
  calculate,
  type CalculateInput,
  type CalculationError,
  type CalculationField,
} from "./calculate";
import type { Operation } from "../domain/operations";
import type { OperandSlot } from "../domain/operand";

export interface CalculatorFieldErrors {
  operandA: string | null;
  operandB: string | null;
  operation: string | null;
}

export type CalculatorStatus = "idle" | "success" | "error";

export interface CalculatorState {
  readonly operandA: string;
  readonly operandB: string;
  /** Operação tal como selecionada na interface ("" quando nada selecionado). */
  readonly operation: string;
  readonly result: string | null;
  readonly status: CalculatorStatus;
  readonly errors: CalculatorFieldErrors;
  readonly errorCode: CalculationError["code"] | null;
}

export interface CalculatorInitialValues {
  readonly operandA?: string;
  readonly operandB?: string;
  readonly operation?: string;
}

export interface Calculator {
  getState(): CalculatorState;
  setOperand(slot: OperandSlot, value: string): CalculatorState;
  setOperation(value: string): CalculatorState;
  submit(): CalculatorState;
  reset(): CalculatorState;
}

function emptyErrors(): CalculatorFieldErrors {
  return { operandA: null, operandB: null, operation: null };
}

function errorsFor(field: CalculationField, message: string): CalculatorFieldErrors {
  const errors = emptyErrors();

  if (field === "operandA") {
    errors.operandA = message;
  } else if (field === "operandB") {
    errors.operandB = message;
  } else {
    errors.operation = message;
  }

  return errors;
}

function withoutError(errors: CalculatorFieldErrors, field: CalculationField): CalculatorFieldErrors {
  const next: CalculatorFieldErrors = { ...errors };
  next[field] = null;
  return next;
}

export function createCalculator(initial: CalculatorInitialValues = {}): Calculator {
  let state: CalculatorState = {
    operandA: initial.operandA ?? "",
    operandB: initial.operandB ?? "",
    operation: initial.operation ?? "",
    result: null,
    status: "idle",
    errors: emptyErrors(),
    errorCode: null,
  };

  function update(patch: Partial<CalculatorState>): CalculatorState {
    state = { ...state, ...patch };
    return state;
  }

  return {
    getState: () => state,

    setOperand(slot, value) {
      const field: CalculationField = slot === "A" ? "operandA" : "operandB";
      const patch: Partial<CalculatorState> =
        slot === "A" ? { operandA: value } : { operandB: value };

      return update({
        ...patch,
        // Editar a entrada invalida o resultado anterior e o erro desse campo.
        result: null,
        status: "idle",
        errorCode: null,
        errors: withoutError(state.errors, field),
      });
    },

    setOperation(value) {
      return update({
        operation: value,
        result: null,
        status: "idle",
        errorCode: null,
        errors: withoutError(state.errors, "operation"),
      });
    },

    submit() {
      const input: CalculateInput = {
        operandA: state.operandA,
        operandB: state.operandB,
        operation: state.operation,
      };

      const outcome = calculate(input);

      if (!outcome.ok) {
        return update({
          result: null,
          status: "error",
          errorCode: outcome.error.code,
          errors: errorsFor(outcome.error.field, outcome.error.message),
        });
      }

      return update({
        result: outcome.formatted,
        status: "success",
        errorCode: null,
        errors: emptyErrors(),
      });
    },

    reset() {
      return update({
        operandA: "",
        operandB: "",
        operation: "",
        result: null,
        status: "idle",
        errorCode: null,
        errors: emptyErrors(),
      });
    },
  };
}

/** Operação resolvida a partir do estado, para uso da interface. */
export function selectedOperation(state: CalculatorState): Operation | null {
  const trimmed = state.operation.trim();

  if (trimmed === "+" || trimmed === "-" || trimmed === "×" || trimmed === "÷") {
    return trimmed;
  }

  return null;
}
