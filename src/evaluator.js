export const SYNTAX_ERROR_MESSAGE = 'Erro: expressão inválida.';
export const DIVISION_BY_ZERO_MESSAGE = 'Erro: divisão por zero.';
export const UNREPRESENTABLE_RESULT_MESSAGE = 'Erro: resultado não representável.';

export class EvaluationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'EvaluationError';
  }
}

const OPERATOR_CHARACTERS = '+-*/%^()';

function tokenize(source) {
  const tokens = [];
  let position = 0;

  while (position < source.length) {
    const character = source[position];

    if (/\s/.test(character)) {
      position += 1;
      continue;
    }

    if (/[0-9.]/.test(character)) {
      let end = position;
      while (end < source.length && /[0-9.]/.test(source[end])) end += 1;
      const literal = source.slice(position, end);
      if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(literal)) throw new EvaluationError(SYNTAX_ERROR_MESSAGE);
      tokens.push({ type: 'number', value: Number(literal) });
      position = end;
      continue;
    }

    if (OPERATOR_CHARACTERS.includes(character)) {
      tokens.push({ type: character });
      position += 1;
      continue;
    }

    throw new EvaluationError(SYNTAX_ERROR_MESSAGE);
  }

  return tokens;
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.position = 0;
  }

  peek() {
    return this.tokens[this.position];
  }

  advance() {
    const token = this.tokens[this.position];
    this.position += 1;
    return token;
  }

  parseExpression() {
    let value = this.parseTerm();
    while (this.peek() && (this.peek().type === '+' || this.peek().type === '-')) {
      const operator = this.advance().type;
      const right = this.parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  parseTerm() {
    let value = this.parseFactor();
    while (this.peek() && ['*', '/', '%'].includes(this.peek().type)) {
      const operator = this.advance().type;
      const right = this.parseFactor();
      if ((operator === '/' || operator === '%') && right === 0) {
        throw new EvaluationError(DIVISION_BY_ZERO_MESSAGE);
      }
      if (operator === '*') value *= right;
      else if (operator === '/') value /= right;
      else value %= right;
    }
    return value;
  }

  parseFactor() {
    const base = this.parseUnary();
    if (this.peek() && this.peek().type === '^') {
      this.advance();
      const exponent = this.parseFactor();
      return base ** exponent;
    }
    return base;
  }

  parseUnary() {
    const token = this.peek();
    if (token && (token.type === '+' || token.type === '-')) {
      this.advance();
      const value = this.parseUnary();
      return token.type === '-' ? -value : value;
    }
    return this.parsePrimary();
  }

  parsePrimary() {
    const token = this.advance();
    if (!token) throw new EvaluationError(SYNTAX_ERROR_MESSAGE);

    if (token.type === 'number') return token.value;

    if (token.type === '(') {
      const value = this.parseExpression();
      const closing = this.advance();
      if (!closing || closing.type !== ')') throw new EvaluationError(SYNTAX_ERROR_MESSAGE);
      return value;
    }

    throw new EvaluationError(SYNTAX_ERROR_MESSAGE);
  }
}

/**
 * Avalia uma expressão aritmética simples (`+ - * / % ^` e parênteses).
 *
 * Lança `EvaluationError` com uma mensagem pronta a apresentar ao utilizador
 * quando a expressão é inválida ou quando o resultado não é representável.
 */
export function evaluateExpression(source) {
  const input = typeof source === 'string' ? source : '';
  const parser = new Parser(tokenize(input));
  if (parser.tokens.length === 0) throw new EvaluationError(SYNTAX_ERROR_MESSAGE);

  const value = parser.parseExpression();
  if (parser.position < parser.tokens.length) throw new EvaluationError(SYNTAX_ERROR_MESSAGE);
  if (!Number.isFinite(value)) throw new EvaluationError(UNREPRESENTABLE_RESULT_MESSAGE);

  return value;
}
