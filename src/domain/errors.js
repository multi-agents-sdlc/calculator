/**
 * Erros de domínio do histórico de cálculos.
 *
 * Cada erro expõe um `code` estável para que as camadas de transporte
 * (HTTP, CLI, UI) possam mapear a falha sem depender do texto da mensagem.
 */

export class DomainError extends Error {
  /**
   * @param {string} message
   * @param {string} code
   */
  constructor(message, code) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}

/** Input externo inválido: formato, limites ou campos em falta (mapeável para 400/422). */
export class ValidationError extends DomainError {
  /**
   * @param {string} message
   * @param {string | null} [field]
   */
  constructor(message, field = null) {
    super(message, 'HISTORY_INVALID_INPUT');
    this.name = 'ValidationError';
    this.field = field;
  }
}

/** Recurso inexistente no histórico (mapeável para 404). */
export class NotFoundError extends DomainError {
  /**
   * @param {string} id
   */
  constructor(id) {
    super(`O cálculo "${id}" não existe no histórico.`, 'HISTORY_ENTRY_NOT_FOUND');
    this.name = 'NotFoundError';
    this.id = id;
  }
}
