/**
 * Erros de domínio da calculadora.
 *
 * São erros "esperados": o ciclo de consola distingue-os de falhas inesperadas,
 * apresentando uma mensagem ao utilizador e continuando a interação.
 */

/** Base para todos os erros provocados por input do utilizador. */
export class CalculatorError extends Error {
  constructor(message) {
    super(message);
    this.name = new.target.name;
  }
}

/** Divisão por zero (inclui `0 / 0`). */
export class DivisionByZeroError extends CalculatorError {
  constructor() {
    super('divisão por zero não é permitida');
  }
}

/** Expressão que não respeita o formato `<número> <operador> <número>`. */
export class InvalidExpressionError extends CalculatorError {
  /**
   * @param {string} [detail] explicação adicional apresentada ao utilizador
   */
  constructor(detail) {
    super(detail ? `expressão inválida: ${detail}` : 'expressão inválida');
  }
}
