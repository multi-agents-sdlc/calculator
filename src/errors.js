/**
 * Erros de domínio da calculadora.
 *
 * Cada erro transporta um `code` estável para que as camadas de transporte
 * (HTTP, CLI, UI) possam mapear a falha sem inspecionar mensagens de texto.
 */

export const ERROR_CODES = Object.freeze({
  /** Operando vazio, não numérico ou com formato inválido. */
  INVALID_OPERAND: 'INVALID_OPERAND',
  /** Divisor igual a zero: não existe resultado numérico. */
  DIVISION_BY_ZERO: 'DIVISION_BY_ZERO',
  /** Operador desconhecido ou não suportado. */
  UNSUPPORTED_OPERATOR: 'UNSUPPORTED_OPERATOR',
});

export class CalculatorError extends Error {
  /**
   * @param {string} code Um dos valores de {@link ERROR_CODES}.
   * @param {string} message Mensagem segura para apresentar ao utilizador.
   * @param {Record<string, unknown>} [details] Contexto adicional (sem segredos).
   */
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'CalculatorError';
    this.code = code;
    this.details = Object.freeze({ ...details });
  }
}

/**
 * @param {unknown} value
 * @returns {value is CalculatorError}
 */
export function isCalculatorError(value) {
  return value instanceof CalculatorError;
}
