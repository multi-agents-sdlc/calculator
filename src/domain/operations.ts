/**
 * Operações suportadas pela calculadora e respetivos símbolos de interface.
 *
 * O núcleo de cálculo não conhece texto: recebe sempre {@link Decimal} já
 * validado pela camada de validação de operandos.
 */

import {
  type Decimal,
  divideDecimals,
  MAX_RESULT_DECIMAL_PLACES,
  multiplyDecimals,
  subtractDecimals,
  addDecimals,
} from "./decimal";

export type Operation = "+" | "-" | "×" | "÷";

export const OPERATIONS: readonly Operation[] = ["+", "-", "×", "÷"];

/** Rótulos acessíveis (usados em `<option>` e em mensagens de erro). */
export const OPERATION_LABELS: Readonly<Record<Operation, string>> = {
  "+": "adição",
  "-": "subtração",
  "×": "multiplicação",
  "÷": "divisão",
};

const OPERATION_ALIASES: Readonly<Record<string, Operation>> = {
  "+": "+",
  "-": "-",
  "−": "-",
  "–": "-",
  "*": "×",
  x: "×",
  X: "×",
  "×": "×",
  "/": "÷",
  ":": "÷",
  "÷": "÷",
};

export const OPERATIONS_HELP_TEXT = `Escolhe uma operação: ${OPERATIONS.map(
  (operation) => `${operation} (${OPERATION_LABELS[operation]})`,
).join(", ")}. Os resultados de divisão são apresentados com até ${MAX_RESULT_DECIMAL_PLACES} casas decimais.`;

/** Resolve o símbolo selecionado na interface para a operação canónica. */
export function parseOperation(raw: string): Operation | null {
  if (typeof raw !== "string") {
    return null;
  }

  return OPERATION_ALIASES[raw.trim()] ?? null;
}

export interface ApplyOperationOptions {
  readonly decimalPlaces?: number;
}

/**
 * Aplica a operação aos dois operandos.
 *
 * @throws {import("./decimal").DivisionByZeroError} em `÷` com divisor zero.
 */
export function applyOperation(
  operation: Operation,
  a: Decimal,
  b: Decimal,
  options: ApplyOperationOptions = {},
): Decimal {
  const decimalPlaces = options.decimalPlaces ?? MAX_RESULT_DECIMAL_PLACES;

  switch (operation) {
    case "+":
      return addDecimals(a, b);
    case "-":
      return subtractDecimals(a, b);
    case "×":
      return multiplyDecimals(a, b);
    case "÷":
      return divideDecimals(a, b, decimalPlaces);
  }
}
