import { DivisionByZeroError, InvalidExpressionError } from './errors.js';

const MAX_EXPRESSION_LENGTH = 1024;
const DIGIT = /[0-9]/;

/**
 * Converte uma expressão em tokens.
 *
 * Suporta números inteiros/decimais (`.` ou `,`), `+ - * /` e parênteses.
 * Qualquer carácter desconhecido é uma expressão inválida.
 *
 * @param {string} source
 * @returns {Array<{type: string, value?: number, literal?: string}>}
 */
export function tokenize(source) {
  const tokens = [];
  let index = 0;

  while (index < source.length) {
    const character = source[index];

    if (/\s/.test(character)) {
      index += 1;
      continue;
    }

    if (DIGIT.test(character) || (isDecimalSeparator(character) && DIGIT.test(source[index + 1] ?? ''))) {
      let cursor = index;
      while (cursor < source.length && DIGIT.test(source[cursor])) cursor += 1;
      if (isDecimalSeparator(source[cursor] ?? '')) {
        cursor += 1;
        while (cursor < source.length && DIGIT.test(source[cursor])) cursor += 1;
      }
      const literal = source.slice(index, cursor);
      tokens.push({ type: 'number', value: Number(literal.replace(',', '.')), literal });
      index = cursor;
      continue;
    }

    if ('+-*/()'.includes(character)) {
      tokens.push({ type: character });
      index += 1;
      continue;
    }

    throw new InvalidExpressionError(`carácter inválido "${character}"`);
  }

  return tokens;
}

/**
 * Formata um resultado numérico sem ruído de vírgula flutuante.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new InvalidExpressionError('o resultado não é um número finito');
  }
  const normalized = Object.is(value, -0) ? 0 : value;
  return String(Number.parseFloat(normalized.toPrecision(12)));
}

/**
 * Avalia uma expressão aritmética e devolve o resultado já formatado.
 *
 * O texto devolvido é o valor que fica registado no histórico, para que
 * consultas posteriores não recalculem a expressão.
 *
 * @param {string} source
 * @returns {string}
 */
export function evaluateExpression(source) {
  if (typeof source !== 'string') {
    throw new InvalidExpressionError('a expressão tem de ser texto');
  }
  if (source.length > MAX_EXPRESSION_LENGTH) {
    throw new InvalidExpressionError('expressão demasiado longa');
  }

  const tokens = tokenize(source);
  if (tokens.length === 0) {
    throw new InvalidExpressionError('expressão vazia');
  }

  const parser = new Parser(tokens);
  const value = parser.parseExpression();
  parser.expectEnd();

  return formatNumber(value);
}

function isDecimalSeparator(character) {
  return character === '.' || character === ',';
}

function describeToken(token) {
  if (token.type === 'number') return `"${token.literal}"`;
  return `"${token.type}"`;
}

class Parser {
  /** @param {Array<{type: string, value?: number, literal?: string}>} tokens */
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

  expectEnd() {
    const token = this.peek();
    if (token !== undefined) {
      throw new InvalidExpressionError(`token inesperado ${describeToken(token)}`);
    }
  }

  parseExpression() {
    let value = this.parseTerm();
    for (;;) {
      const token = this.peek();
      if (token === undefined) return value;
      if (token.type === '+') {
        this.next();
        value += this.parseTerm();
        continue;
      }
      if (token.type === '-') {
        this.next();
        value -= this.parseTerm();
        continue;
      }
      return value;
    }
  }

  parseTerm() {
    let value = this.parseUnary();
    for (;;) {
      const token = this.peek();
      if (token === undefined) return value;
      if (token.type === '*') {
        this.next();
        value *= this.parseUnary();
        continue;
      }
      if (token.type === '/') {
        this.next();
        const divisor = this.parseUnary();
        if (divisor === 0) {
          throw new DivisionByZeroError();
        }
        value /= divisor;
        continue;
      }
      return value;
    }
  }

  parseUnary() {
    const token = this.peek();
    if (token !== undefined && token.type === '-') {
      this.next();
      return -this.parseUnary();
    }
    if (token !== undefined && token.type === '+') {
      this.next();
      return this.parseUnary();
    }
    return this.parsePrimary();
  }

  parsePrimary() {
    const token = this.next();
    if (token === undefined) {
      throw new InvalidExpressionError('expressão incompleta');
    }
    if (token.type === 'number') {
      return token.value ?? 0;
    }
    if (token.type === '(') {
      const value = this.parseExpression();
      const closing = this.next();
      if (closing === undefined || closing.type !== ')') {
        throw new InvalidExpressionError('parêntese não fechado');
      }
      return value;
    }
    throw new InvalidExpressionError(`token inesperado ${describeToken(token)}`);
  }
}
