/**
 * Avaliação aritmética de expressões escritas no terminal.
 *
 * Sem `eval`: o input é tratado como não confiável e analisado por um parser
 * descendente recursivo que só conhece números, parênteses e os operadores
 * `+ - * / % ^`. Erros de input são devolvidos como mensagens simples (texto
 * plano), nunca como exceções que cheguem ao utilizador.
 */

const NUMBER_PATTERN = /^(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)$/;
const SUPPORTED_OPERATORS = new Set(['+', '-', '*', '/', '%', '^']);
const PRECEDENCE = { '+': 1, '-': 1, '*': 2, '/': 2, '%': 2, '^': 3 };

class ExpressionError extends Error {}

function isDigit(character) {
  return character >= '0' && character <= '9';
}

/**
 * Formata um número para apresentação, sem ruído de vírgula flutuante
 * (`0.1 + 0.2` apresenta `0.3` e não `0.30000000000000004`).
 *
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (!Number.isFinite(value)) {
    return String(value);
  }
  const rounded = Number(value.toPrecision(15));
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function tokenize(input) {
  const tokens = [];
  let index = 0;

  while (index < input.length) {
    const character = input[index];

    if (character === ' ' || character === '\t') {
      index += 1;
      continue;
    }

    if (isDigit(character) || character === '.') {
      let literal = '';
      while (index < input.length && (isDigit(input[index]) || input[index] === '.')) {
        literal += input[index];
        index += 1;
      }
      if (!NUMBER_PATTERN.test(literal)) {
        throw new ExpressionError(`número inválido "${literal}"`);
      }
      tokens.push({ type: 'number', value: Number(literal) });
      continue;
    }

    if (SUPPORTED_OPERATORS.has(character) || character === '(' || character === ')') {
      tokens.push({ type: character });
      index += 1;
      continue;
    }

    throw new ExpressionError(`carácter inválido "${character}"`);
  }

  return tokens;
}

class Parser {
  /** @param {Array<{type: string, value?: number}>} tokens */
  constructor(tokens) {
    this.tokens = tokens;
    this.index = 0;
  }

  peek() {
    return this.tokens[this.index];
  }

  next() {
    const token = this.tokens[this.index];
    this.index += 1;
    return token;
  }

  parseExpression() {
    let value = this.parseTerm();
    let token = this.peek();

    while (token && (token.type === '+' || token.type === '-')) {
      this.next();
      const right = this.parseTerm();
      value = token.type === '+' ? value + right : value - right;
      token = this.peek();
    }

    return value;
  }

  parseTerm() {
    let value = this.parseUnary();
    let token = this.peek();

    while (token && (token.type === '*' || token.type === '/' || token.type === '%')) {
      this.next();
      const right = this.parseUnary();
      if ((token.type === '/' || token.type === '%') && right === 0) {
        throw new ExpressionError('divisão por zero');
      }
      if (token.type === '*') {
        value *= right;
      } else if (token.type === '/') {
        value /= right;
      } else {
        value %= right;
      }
      token = this.peek();
    }

    return value;
  }

  parseUnary() {
    const token = this.peek();

    if (token && (token.type === '+' || token.type === '-')) {
      this.next();
      const value = this.parseUnary();
      return token.type === '-' ? -value : value;
    }

    return this.parsePower();
  }

  parsePower() {
    const base = this.parsePrimary();
    const token = this.peek();

    if (token && token.type === '^') {
      this.next();
      const exponent = this.parseUnary();
      return base ** exponent;
    }

    return base;
  }

  parsePrimary() {
    const token = this.next();

    if (!token) {
      throw new ExpressionError('expressão incompleta');
    }

    if (token.type === 'number') {
      return token.value ?? 0;
    }

    if (token.type === '(') {
      const value = this.parseExpression();
      const closing = this.next();
      if (!closing || closing.type !== ')') {
        throw new ExpressionError('parênteses por fechar');
      }
      return value;
    }

    if (token.type === ')') {
      throw new ExpressionError('parênteses a mais');
    }

    throw new ExpressionError(`operador "${token.type}" fora de posição`);
  }

  expectEnd() {
    if (this.index < this.tokens.length) {
      const token = this.peek();
      throw new ExpressionError(`símbolo inesperado "${token.type}"`);
    }
  }
}

/**
 * Avalia uma expressão aritmética.
 *
 * @param {string} input
 * @returns {{ok: true, value: number} | {ok: false, error: string}}
 */
export function evaluateExpression(input) {
  if (typeof input !== 'string' || input.trim() === '') {
    return { ok: false, error: 'expressão vazia' };
  }

  try {
    const parser = new Parser(tokenize(input));
    const value = parser.parseExpression();
    parser.expectEnd();

    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return { ok: false, error: 'resultado não numérico' };
    }

    return { ok: true, value };
  } catch (error) {
    if (error instanceof ExpressionError) {
      return { ok: false, error: error.message };
    }
    return { ok: false, error: 'expressão inválida' };
  }
}

export { PRECEDENCE };
