/**
 * Núcleo de domínio: cálculo aritmético puro.
 *
 * Não conhece transporte (CLI/API), não escreve na consola e não captura erros:
 * sinaliza as falhas esperadas com `CalculationError` para que a fronteira de
 * erro da aplicação as converta em mensagens do catálogo.
 */

import { divisionByZero, invalidOperand, invalidOperator } from "./errors.js";
import { SUPPORTED_OPERATORS, type Operator } from "./messages.js";

export function isSupportedOperator(value: string): value is Operator {
  return (SUPPORTED_OPERATORS as readonly string[]).includes(value);
}

function assertFiniteOperand(field: string, value: number): void {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw invalidOperand(field, String(value));
  }
}

export function calculate(left: number, operator: Operator, right: number): number;
export function calculate(left: number, operator: string, right: number): number;
export function calculate(left: number, operator: string, right: number): number {
  assertFiniteOperand("esquerdo", left);
  assertFiniteOperand("direito", right);

  if (!isSupportedOperator(operator)) {
    throw invalidOperator(operator);
  }

  switch (operator) {
    case "+":
      return left + right;
    case "-":
      return left - right;
    case "*":
      return left * right;
    case "/":
      if (right === 0) {
        throw divisionByZero();
      }
      return left / right;
  }
}
