/**
 * Erros de domínio da calculadora.
 *
 * Os códigos são estáveis e independentes do transporte (consola, HTTP, ...).
 * A tradução para texto de utilizador vive em `error-messages.js`, para que a
 * mesma regra de negócio possa ser reaproveitada por outras interfaces.
 */

export const ErrorCode = Object.freeze({
  /** Entrada terminada sem operandos suficientes (ex.: "5 +"). */
  MISSING_OPERANDS: 'MISSING_OPERANDS',
  /** Operador fora do conjunto suportado (ex.: "5 ^ 2"). */
  UNKNOWN_OPERATOR: 'UNKNOWN_OPERATOR',
  /** Operando que não é um literal numérico (ex.: "abc + 2"). */
  NOT_A_NUMBER: 'NOT_A_NUMBER',
  /** Entrada que não respeita o formato esperado. */
  INVALID_FORMAT: 'INVALID_FORMAT',
  /** Divisão por zero — regra de negócio inviolável. */
  DIVISION_BY_ZERO: 'DIVISION_BY_ZERO',
  /** Resultado não representável como número finito (overflow). */
  RESULT_NOT_FINITE: 'RESULT_NOT_FINITE',
});

/**
 * Erro de domínio transportável: carrega sempre um `code` estável.
 */
export class CalculatorError extends Error {
  /**
   * @param {string} code Um valor de {@link ErrorCode}.
   * @param {Record<string, unknown>} [details] Contexto seguro para diagnóstico.
   */
  constructor(code, details = {}) {
    super(code);
    this.name = 'CalculatorError';
    this.code = code;
    this.details = details;
  }
}

/**
 * @param {unknown} value
 * @returns {value is CalculatorError}
 */
export function isCalculatorError(value) {
  return value instanceof CalculatorError;
}
