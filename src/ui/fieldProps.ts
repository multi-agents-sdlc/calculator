/**
 * Propriedades de acessibilidade dos campos de operando.
 *
 * Mantém a ligação rótulo ↔ campo ↔ texto de ajuda ↔ mensagem de erro num único
 * lugar, para que a interface (HTML, React, Vue, …) apenas faça spread do
 * resultado no elemento de input.
 */

import type { CalculatorState } from "../application/calculatorState";
import { OPERAND_HELP_TEXT, type OperandSlot } from "../domain/operand";

export interface OperandFieldProps {
  readonly id: string;
  readonly name: string;
  readonly label: string;
  readonly required: true;
  readonly inputMode: "decimal";
  readonly autoComplete: "off";
  readonly value: string;
  /** Texto de ajuda associado ao campo (separador decimal aceite). */
  readonly helpText: string;
  readonly helpId: string;
  /** `true` quando existe mensagem de validação para este campo. */
  readonly invalid: boolean;
  readonly errorId: string;
  readonly errorMessage: string | null;
  /** Valor para `aria-describedby`: inclui ajuda e, se existir, o erro. */
  readonly describedBy: string;
}

export function getOperandFieldProps(state: CalculatorState, slot: OperandSlot): OperandFieldProps {
  const id = `operand-${slot.toLowerCase()}`;
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const errorMessage = slot === "A" ? state.errors.operandA : state.errors.operandB;
  const invalid = errorMessage !== null;

  return {
    id,
    name: id,
    label: `Operando ${slot}`,
    required: true,
    inputMode: "decimal",
    autoComplete: "off",
    value: slot === "A" ? state.operandA : state.operandB,
    helpText: OPERAND_HELP_TEXT,
    helpId,
    invalid,
    errorId,
    errorMessage,
    describedBy: invalid ? `${helpId} ${errorId}` : helpId,
  };
}
