/**
 * Erros de domínio da avaliação de expressões.
 *
 * São erros "esperados": a sessão transforma-os numa mensagem para o
 * utilizador sem registar nada no histórico.
 */
export class InvalidExpressionError extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidExpressionError';
  }
}

export class DivisionByZeroError extends Error {
  constructor(message = 'divisão por zero não é permitida') {
    super(message);
    this.name = 'DivisionByZeroError';
  }
}
