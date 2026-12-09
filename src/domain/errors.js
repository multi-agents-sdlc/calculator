/**
 * Erros de domínio da calculadora.
 *
 * Todos os erros recuperáveis expõem um `code` estável para que as camadas
 * superiores (aplicação/CLI) possam reagir sem inspecionar mensagens.
 */
export class CalculatorError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   */
  constructor(code, message) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

export class InvalidOperandError extends CalculatorError {
  /**
   * @param {1 | 2} position
   */
  constructor(position) {
    const label = position === 2 ? 'segundo' : 'primeiro';
    super('INVALID_OPERAND', `O ${label} operando não é um número válido.`);
    this.position = position;
  }
}

export class DivisionByZeroError extends CalculatorError {
  constructor() {
    super(
      'DIVISION_BY_ZERO',
      'Erro: não é possível dividir por zero. Indique um divisor diferente de zero.',
    );
  }
}

export class UnknownOperationError extends CalculatorError {
  /**
   * @param {string} operationId
   */
  constructor(operationId) {
    super('UNKNOWN_OPERATION', `Operação desconhecida: "${operationId}".`);
    this.operationId = operationId;
  }
}
