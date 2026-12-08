/**
 * Erros de domínio da calculadora.
 *
 * Os códigos e as mensagens são parte do contrato observável da aplicação:
 * são estáveis, não contêm stack traces nem detalhes internos, e são os mesmos
 * independentemente de quantas vezes a mesma expressão inválida for submetida.
 */

/** Códigos de erro estáveis devolvidos ao chamador. */
export const ERROR_CODES = Object.freeze({
  /** Texto não numérico ou entrada sem conteúdo utilizável. */
  INVALID_INPUT: 'INVALID_INPUT',
  /** Operador não suportado (ex.: `$`). */
  INVALID_OPERATOR: 'INVALID_OPERATOR',
  /** Expressão mal formada (ex.: `5 +`). */
  INVALID_SYNTAX: 'INVALID_SYNTAX',
  /** Divisão ou resto com divisor zero. */
  DIVISION_BY_ZERO: 'DIVISION_BY_ZERO',
  /** Resultado não representável como número finito. */
  RESULT_NOT_FINITE: 'RESULT_NOT_FINITE',
  /** Última barreira: falha inesperada convertida em erro de domínio. */
  UNEXPECTED_ERROR: 'UNEXPECTED_ERROR',
});

/** Mensagens apresentadas ao utilizador, por código de erro. */
export const ERROR_MESSAGES = Object.freeze({
  [ERROR_CODES.INVALID_INPUT]: 'Entrada inválida: introduza apenas números',
  [ERROR_CODES.INVALID_SYNTAX]: 'Expressão inválida: verifique a sintaxe introduzida',
  [ERROR_CODES.DIVISION_BY_ZERO]: 'Erro: divisão por zero não é permitida',
  [ERROR_CODES.RESULT_NOT_FINITE]: 'Erro: o resultado da expressão não é um número finito',
  [ERROR_CODES.UNEXPECTED_ERROR]: 'Erro inesperado ao avaliar a expressão. Tente novamente',
});

/** Operadores efetivamente aceites pela gramática (inclui o resto `%`). */
export const SUPPORTED_OPERATORS = Object.freeze(['+', '-', '*', '/', '%']);

/** Operadores anunciados na mensagem de erro de operador inválido. */
export const ANNOUNCED_OPERATORS = Object.freeze(['+', '-', '*', '/']);

/**
 * Mensagem normalizada de operador inválido.
 * @param {string} operator
 * @returns {string}
 */
export function invalidOperatorMessage(operator) {
  return `Operador inválido: '${operator}' não é suportado. Operadores válidos: ${ANNOUNCED_OPERATORS.join(' ')}`;
}

/**
 * Erro de domínio. É lançado apenas dentro do domínio e convertido numa resposta
 * de erro pela camada de aplicação — nunca atravessa a fronteira pública.
 */
export class CalculatorError extends Error {
  /**
   * @param {string} code
   * @param {{ message?: string, position?: number, operator?: string }} [details]
   */
  constructor(code, details = {}) {
    super(details.message ?? ERROR_MESSAGES[code] ?? ERROR_MESSAGES[ERROR_CODES.UNEXPECTED_ERROR]);
    this.name = 'CalculatorError';
    this.code = code;
    this.type = code;
    if (details.position !== undefined) this.position = details.position;
    if (details.operator !== undefined) this.operator = details.operator;
  }
}

/** @param {number} [position] */
export function invalidInputError(position) {
  return new CalculatorError(ERROR_CODES.INVALID_INPUT, { position });
}

/**
 * @param {string} operator
 * @param {number} [position]
 */
export function invalidOperatorError(operator, position) {
  return new CalculatorError(ERROR_CODES.INVALID_OPERATOR, {
    operator,
    position,
    message: invalidOperatorMessage(operator),
  });
}

/** @param {number} [position] */
export function invalidSyntaxError(position) {
  return new CalculatorError(ERROR_CODES.INVALID_SYNTAX, { position });
}

/**
 * Divisão e resto por zero partilham o mesmo código e a mesma mensagem.
 * @param {{ operator?: string, position?: number }} [details]
 */
export function divisionByZeroError(details = {}) {
  return new CalculatorError(ERROR_CODES.DIVISION_BY_ZERO, {
    operator: details.operator,
    position: details.position,
  });
}

export function notFiniteError() {
  return new CalculatorError(ERROR_CODES.RESULT_NOT_FINITE);
}

export function unexpectedError() {
  return new CalculatorError(ERROR_CODES.UNEXPECTED_ERROR);
}
