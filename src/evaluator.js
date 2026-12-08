/**
 * Avaliação de expressões aritméticas da calculadora.
 *
 * As mensagens de erro são estáveis e fazem parte do contrato da CLI:
 * são apresentadas tal como estão definidas aqui.
 */

export const SYNTAX_ERROR_MESSAGE = 'Erro: expressão inválida.';
export const DIVISION_BY_ZERO_MESSAGE = 'Erro: divisão por zero.';
export const OUT_OF_RANGE_MESSAGE = 'Erro: resultado fora do intervalo suportado.';

const OPERATORS = '+-*/()';
const NUMBER_PATTERN = /^[0-9]+(?:\.[0-9]+)?/;

/** Erro de avaliação com mensagem já pronta para o utilizador. */
export class EvaluationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'EvaluationError';
  }
}

function tokenize(source) {
  const tokens = [];
  let index = 0;

  while (index < source.length) {
    const char = source[index];

    if (/\s/.test(char)) {
      index += 1;
      continue;
    }

    if (OPERATORS.includes(char)) {
      tokens.push(char);
      index += 1;
      continue;
    }

    if (char >= '0' && char <= '9') {
      const match = NUMBER_PATTERN.exec(source.slice(index));
      tokens.push(match[0]);
      index += match[0].length;
      continue;
    }

    throw new EvaluationError(SYNTAX_ERROR_MESSAGE);
  }

  return tokens;
}

function formatNumber(value) {
  if (!Number.isFinite(value)) {
    throw new EvaluationError(OUT_OF_RANGE_MESSAGE);
  }

  if (Number.isInteger(value)) {
    return String(value);
  }

  // Evita ruído binário (0.30000000000000004) mantendo 12 dígitos significativos.
  return String(Number(value.toPrecision(12)));
}

class Parser {
  #tokens;
  #position = 0;

  constructor(tokens) {
    this.#tokens = tokens;
  }

  parse() {
    const value = this.#expression();
    if (!this.#atEnd()) {
      throw new EvaluationError(SYNTAX_ERROR_MESSAGE);
    }
    return value;
  }

  #atEnd() {
    return this.#position >= this.#tokens.length;
  }

  #peek() {
    return this.#tokens[this.#position];
  }

  #expression() {
    let value = this.#term();

    while (!this.#atEnd() && (this.#peek() === '+' || this.#peek() === '-')) {
      const operator = this.#tokens[this.#position];
      this.#position += 1;
      const right = this.#term();
      value = operator === '+' ? value + right : value - right;
    }

    return value;
  }

  #term() {
    let value = this.#unary();

    while (!this.#atEnd() && (this.#peek() === '*' || this.#peek() === '/')) {
      const operator = this.#tokens[this.#position];
      this.#position += 1;
      const right = this.#unary();

      if (operator === '/') {
        if (right === 0) {
          throw new EvaluationError(DIVISION_BY_ZERO_MESSAGE);
        }
        value /= right;
        continue;
      }

      value *= right;
    }

    return value;
  }

  #unary() {
    if (!this.#atEnd() && (this.#peek() === '+' || this.#peek() === '-')) {
      const operator = this.#tokens[this.#position];
      this.#position += 1;
      const value = this.#unary();
      return operator === '-' ? -value : value;
    }

    return this.#primary();
  }

  #primary() {
    if (this.#atEnd()) {
      throw new EvaluationError(SYNTAX_ERROR_MESSAGE);
    }

    const token = this.#peek();

    if (token === '(') {
      this.#position += 1;
      const value = this.#expression();
      if (this.#atEnd() || this.#peek() !== ')') {
        throw new EvaluationError(SYNTAX_ERROR_MESSAGE);
      }
      this.#position += 1;
      return value;
    }

    if (NUMBER_PATTERN.test(token) && NUMBER_PATTERN.exec(token)[0] === token) {
      this.#position += 1;
      return Number(token);
    }

    throw new EvaluationError(SYNTAX_ERROR_MESSAGE);
  }
}

/**
 * Avalia uma expressão aritmética e devolve o resultado já formatado.
 *
 * @param {string} source expressão tal como submetida pelo utilizador
 * @returns {string} resultado formatado, ex.: "5", "-2.5"
 * @throws {EvaluationError} quando a sintaxe é inválida ou a divisão é por zero
 */
export function evaluateExpression(source) {
  const parser = new Parser(tokenize(String(source ?? '')));
  return formatNumber(parser.parse());
}
