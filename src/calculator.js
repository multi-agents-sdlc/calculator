/**
 * Domínio da calculadora: recebe dois operandos e um operador, valida a entrada
 * e executa a operação.
 *
 * Contrato de saída: nenhuma exceção escapa ao chamador. `evaluate()` devolve
 * sempre um resultado discriminado (`ok: true` | `ok: false`), para que CLI,
 * API ou UI não precisem de `try/catch` nem de interpretar mensagens de erro.
 */

import { ERROR_CODES, InputError, toPublicError } from "./errors.js";
import { validateCalculationInput } from "./validation.js";

/**
 * Operações suportadas. O divisor é validado antes da divisão para que
 * "dividir por zero" seja um erro de negócio e não uma exceção matemática.
 * @type {Readonly<Record<string, (left: number, right: number) => number>>}
 */
export const OPERATIONS = Object.freeze({
  "+": (left, right) => left + right,
  "-": (left, right) => left - right,
  "*": (left, right) => left * right,
  "/": (left, right) => {
    if (right === 0) {
      throw new InputError(ERROR_CODES.DIVISION_BY_ZERO);
    }

    return left / right;
  },
});

/**
 * @typedef {import("./validation.js").CalculationInput} CalculationInput
 */

/**
 * @typedef {{ ok: true, result: number }} CalculationSuccess
 * @typedef {{ ok: false, error: { code: import("./errors.js").ErrorCode, message: string } }} CalculationFailure
 * @typedef {CalculationSuccess | CalculationFailure} CalculationOutcome
 */

/**
 * Valida e calcula. Propaga `InputError` (uso interno / testes).
 * @param {CalculationInput} input
 * @returns {number}
 * @throws {InputError}
 */
export function calculate(input) {
  const { left, operator, right } = validateCalculationInput(input);

  return OPERATIONS[operator](left, right);
}

/**
 * Valida e calcula, devolvendo sempre um resultado seguro para apresentação.
 * @param {CalculationInput} input
 * @returns {CalculationOutcome}
 */
export function evaluate(input) {
  try {
    return { ok: true, result: calculate(input) };
  } catch (error) {
    return { ok: false, error: toPublicError(error) };
  }
}
