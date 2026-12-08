/**
 * Erro de domínio: representa uma violação de regra de negócio
 * (por exemplo, divisão por zero) e não uma falha técnica.
 * A sessão interactiva apresenta a mensagem e mantém-se activa.
 */
export class DomainError extends Error {
  /**
   * @param {string} message Mensagem segura, pronta a mostrar ao utilizador.
   */
  constructor(message) {
    super(message);
    this.name = 'DomainError';
  }
}
