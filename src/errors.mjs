import { ERROR_CODES } from './error-catalog.mjs';

/**
 * Erro de domínio do cálculo.
 *
 * Este erro circula apenas dentro do domínio. A fronteira pública
 * (`calculate`) captura-o e devolve um resultado estruturado, sem stack trace
 * nem tipo de exceção, para que a interface nunca tenha de o tratar.
 */
export class CalculationError extends Error {
  /**
   * @param {string} code código estável do catálogo de erros
   * @param {string} message mensagem amigável já formatada pelo catálogo
   * @param {{ field?: string | null }} [options] campo do formulário a destacar
   */
  constructor(code, message, options = {}) {
    super(message);
    this.name = 'CalculationError';
    this.code = code;
    this.field = options.field ?? null;
  }
}

/**
 * @param {string} code
 * @param {string} message
 * @param {{ field?: string | null }} [options]
 * @returns {never}
 */
export function fail(code, message, options = {}) {
  throw new CalculationError(code, message, options);
}

export { ERROR_CODES };
