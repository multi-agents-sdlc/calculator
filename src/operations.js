/**
 * Regras de cálculo da calculadora.
 *
 * Módulo puro: não conhece consola, ficheiros nem rede. Todas as funções
 * devolvem um `Result` — sucesso com valor numérico ou falha com código de
 * domínio (ver `ErrorCode`).
 */

import { ErrorCode, failure, success } from "./result.js";

/** Operadores suportados pela calculadora. */
export const OPERATORS = Object.freeze({
  ADD: "+",
  SUBTRACT: "-",
  MULTIPLY: "*",
  DIVIDE: "/",
});

/** Lista ordenada dos operadores aceites, útil para validação e mensagens. */
export const SUPPORTED_OPERATORS = Object.freeze(Object.values(OPERATORS));

/**
 * @param {unknown} value
 * @returns {boolean} `true` se for um número finito (inteiro ou decimal)
 */
export function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * Aplica uma função aritmética a dois operandos, validando a entrada e o
 * resultado (evita devolver `Infinity`/`NaN` silenciosamente).
 * @param {unknown} left
 * @param {unknown} right
 * @param {(a: number, b: number) => number} compute
 */
function apply(left, right, compute) {
  if (!isFiniteNumber(left) || !isFiniteNumber(right)) {
    return failure(
      ErrorCode.NON_NUMERIC_OPERAND,
      `Operandos devem ser números finitos (recebido: ${String(left)}, ${String(right)}).`,
    );
  }

  const value = compute(left, right);

  if (!isFiniteNumber(value)) {
    return failure(ErrorCode.INVALID_RESULT, `Resultado não é um número finito (${String(value)}).`);
  }

  return success(value);
}

/** @param {number} left @param {number} right */
export function add(left, right) {
  return apply(left, right, (a, b) => a + b);
}

/** @param {number} left @param {number} right */
export function subtract(left, right) {
  return apply(left, right, (a, b) => a - b);
}

/** @param {number} left @param {number} right */
export function multiply(left, right) {
  return apply(left, right, (a, b) => a * b);
}

/**
 * Divisão. O divisor zero é uma violação de invariante do domínio e devolve
 * erro — nunca um valor.
 * @param {number} left @param {number} right
 */
export function divide(left, right) {
  if (isFiniteNumber(right) && right === 0) {
    return failure(ErrorCode.DIVISION_BY_ZERO, "O divisor não pode ser zero.");
  }

  return apply(left, right, (a, b) => a / b);
}

/**
 * Despacha a operação a partir do símbolo do operador.
 * @param {number} left
 * @param {string} operator
 * @param {number} right
 */
export function calculate(left, operator, right) {
  switch (operator) {
    case OPERATORS.ADD:
      return add(left, right);
    case OPERATORS.SUBTRACT:
      return subtract(left, right);
    case OPERATORS.MULTIPLY:
      return multiply(left, right);
    case OPERATORS.DIVIDE:
      return divide(left, right);
    default:
      return failure(
        ErrorCode.UNKNOWN_OPERATOR,
        `Operador não suportado: ${String(operator)}. Aceites: ${SUPPORTED_OPERATORS.join(" ")}.`,
      );
  }
}
