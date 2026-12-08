/**
 * Erros de domínio/cálculo.
 *
 * Todos expõem um `code` estável para que a camada de apresentação (CLI) possa
 * decidir a mensagem sem depender do texto da mensagem em si.
 */
export class CalculatorError extends Error {
  /**
   * @param {string} message
   * @param {string} code
   */
  constructor(message, code) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

/** Entrada que não respeita a sintaxe `<número> <operador> <número>`. */
export class InvalidExpressionError extends CalculatorError {
  /** @param {string} input */
  constructor(input) {
    super(
      `Comando inválido: "${String(input).trim()}". ` +
        'Use a sintaxe <número> <operador> <número> (ex.: 2 + 3). ' +
        'Escreva "ajuda" para ver as operações disponíveis.',
      'INVALID_EXPRESSION',
    );
  }
}

/** Operação aritmética impossível ou não suportada. */
export class CalculationError extends CalculatorError {
  /**
   * @param {string} message
   * @param {string} code
   */
  constructor(message, code = 'CALCULATION_ERROR') {
    super(message, code);
  }
}
