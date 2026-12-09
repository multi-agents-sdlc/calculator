/**
 * Parser da linha introduzida pelo utilizador.
 *
 * Formato esperado: `<número> <operador> <número>`.
 * O espaçamento é tolerante (nenhum, um ou vários espaços) e os operandos
 * aceitam inteiros, decimais com ponto e sinais (`-5 + 2`, `7.5 / 2`).
 */

import { SUPPORTED_OPERATORS, isFiniteNumber } from "./operations.js";
import { ErrorCode, failure, success } from "./result.js";

/** Fragmento de regex para um número decimal com sinal opcional. */
const NUMBER_SOURCE = String.raw`[+-]?(?:\d+(?:\.\d+)?|\.\d+)`;

const NUMBER_PATTERN = new RegExp(`^${NUMBER_SOURCE}$`);

/** Caracteres dos operadores escapados para uso dentro de uma classe de regex. */
const OPERATOR_CLASS = `[${SUPPORTED_OPERATORS.map((operator) =>
  operator.replace(/[\\\]^-]/g, "\\$&"),
).join("")}]`;

const EXPRESSION_PATTERN = new RegExp(
  `^(${NUMBER_SOURCE})\\s*(${OPERATOR_CLASS})\\s*(${NUMBER_SOURCE})$`,
);

/**
 * @param {unknown} token
 * @returns {boolean} `true` se o token representa um número aceite
 */
export function isNumberToken(token) {
  return typeof token === "string" && NUMBER_PATTERN.test(token);
}

/**
 * Diagnostica uma entrada que não respeita o formato esperado, escolhendo o
 * código de erro mais específico possível.
 * @param {string[]} tokens
 */
function diagnose(tokens) {
  if (tokens.length === 0) {
    return failure(ErrorCode.EMPTY_INPUT, "Entrada vazia.");
  }

  if (tokens.length <= 2) {
    return failure(
      ErrorCode.MISSING_OPERAND,
      `Entrada incompleta: ${tokens.length} token(s) (${tokens.join(" ")}).`,
    );
  }

  if (tokens.length > 3) {
    return failure(ErrorCode.INVALID_INPUT, `Tokens a mais: ${tokens.length} (${tokens.join(" ")}).`);
  }

  const [left, operator, right] = tokens;

  if (!SUPPORTED_OPERATORS.includes(operator)) {
    return failure(ErrorCode.UNKNOWN_OPERATOR, `Operador não suportado: ${operator}.`);
  }

  if (!isNumberToken(left) || !isNumberToken(right)) {
    return failure(ErrorCode.NON_NUMERIC_OPERAND, `Operandos não numéricos: ${left}, ${right}.`);
  }

  return failure(ErrorCode.INVALID_INPUT, `Expressão não reconhecida: ${tokens.join(" ")}.`);
}

/**
 * Converte uma linha do utilizador numa expressão pronta a calcular.
 * @param {string} input
 * @returns {{ ok: true, value: { left: number, operator: string, right: number } }
 *   | { ok: false, error: import("./result.js").CalculationError }}
 */
export function parseExpression(input) {
  const trimmed = String(input ?? "").trim();

  if (trimmed === "") {
    return failure(ErrorCode.EMPTY_INPUT, "Entrada vazia.");
  }

  const match = EXPRESSION_PATTERN.exec(trimmed);

  if (match) {
    const [, rawLeft, operator, rawRight] = match;
    const left = Number(rawLeft);
    const right = Number(rawRight);

    if (!isFiniteNumber(left) || !isFiniteNumber(right)) {
      return failure(ErrorCode.NON_NUMERIC_OPERAND, `Operandos não numéricos: ${rawLeft}, ${rawRight}.`);
    }

    return success({ left, operator, right });
  }

  return diagnose(trimmed.split(/\s+/));
}
