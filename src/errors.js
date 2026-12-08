/**
 * Erro de domínio da calculadora.
 *
 * Carrega um `code` estável (para testes e para a camada de apresentação
 * decidir a mensagem) e uma `message` já pensada para ser mostrada ao
 * utilizador — nunca detalhes internos.
 */
export class CalculatorError extends Error {
  /**
   * @param {string} code Código estável do erro.
   * @param {string} message Mensagem legível e objetiva.
   */
  constructor(code, message) {
    super(message);
    this.name = 'CalculatorError';
    this.code = code;
  }
}
