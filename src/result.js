/**
 * Tipos de resultado usados pelas regras de domínio.
 *
 * As operações e o parser nunca lançam exceções para falhas esperadas
 * (entrada inválida, divisão por zero); devolvem um `Result` explícito para que
 * o chamador seja obrigado a tratar o caso de erro.
 */

/** Códigos de erro de domínio, estáveis e independentes do transporte. */
export const ErrorCode = Object.freeze({
  EMPTY_INPUT: "EMPTY_INPUT",
  INVALID_INPUT: "INVALID_INPUT",
  MISSING_OPERAND: "MISSING_OPERAND",
  NON_NUMERIC_OPERAND: "NON_NUMERIC_OPERAND",
  UNKNOWN_OPERATOR: "UNKNOWN_OPERATOR",
  DIVISION_BY_ZERO: "DIVISION_BY_ZERO",
  INVALID_RESULT: "INVALID_RESULT",
});

/** Erro de domínio com código estável e detalhe técnico opcional. */
export class CalculationError extends Error {
  /**
   * @param {string} code um valor de {@link ErrorCode}
   * @param {string} [detail] detalhe técnico (não mostrado ao utilizador)
   */
  constructor(code, detail) {
    super(detail ?? code);
    this.name = "CalculationError";
    this.code = code;
    this.detail = detail;
  }
}

/**
 * @template T
 * @param {T} value
 * @returns {{ ok: true, value: T }}
 */
export function success(value) {
  return { ok: true, value };
}

/**
 * @param {string} code um valor de {@link ErrorCode}
 * @param {string} [detail]
 * @returns {{ ok: false, error: CalculationError }}
 */
export function failure(code, detail) {
  return { ok: false, error: new CalculationError(code, detail) };
}

/** @param {{ ok: boolean }} result */
export function isSuccess(result) {
  return result?.ok === true;
}

/** @param {{ ok: boolean }} result */
export function isFailure(result) {
  return result?.ok === false;
}
