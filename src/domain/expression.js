import {
  DivisionByZeroError,
  InvalidExpressionError,
  ValidationError,
} from './errors.js';

export const MAX_EXPRESSION_LENGTH = 256;
export const MAX_NESTING_DEPTH = 32;

const RESULT_PRECISION = 12;
const ADDITIVE = new Set(['+', '-']);
const MULTIPLICATIVE = new Set(['*', '/', '%']);
const OPERATOR_CHARACTERS = new Set(['+', '-', '*', '/', '%', '(', ')']);
const NUMBER_PATTERN = /^(?:\d+(?:\.\d+)?|\.\d+)/;

/**
 * @typedef {{ type: 'number' | 'operator', value: number | string, position: number }} Token
 */

/**
 * Converte a expressão em tokens. Não interpreta a expressão — qualquer
 * ambiguidade é resolvida no parser.
 * @param {string} expression
 * @returns {Token[]}
 */
function tokenize(expression) {
  /** @type {Token[]} */
  const tokens = [];
  let index = 0;

  while (index < expression.length) {
    const character = expression[index];

    if (character === ' ' || character === '\t') {
      index += 1;
      continue;
    }

    if (OPERATOR_CHARACTERS.has(character)) {
      tokens.push({ type: 'operator', value: character, position: index });
      index += 1;
      continue;
    }

    const match = NUMBER_PATTERN.exec(expression.slice(index));
    if (match !== null) {
      tokens.push({ type: 'number', value: Number.parseFloat(match[0]), position: index });
      index += match[0].length;
      continue;
    }

    throw new InvalidExpressionError(
      `Carácter inválido "${character}" na posição ${index + 1}.`,
    );
  }

  return tokens;
}

/**
 * Normaliza o resultado para evitar ruído de vírgula flutuante
 * (ex.: 0.1 + 0.2 => 0.3) e rejeita valores não representáveis.
 * @param {number} value
 * @returns {number}
 */
function normalizeResult(value) {
  if (!Number.isFinite(value)) {
    throw new InvalidExpressionError('O resultado não é um número finito.');
  }

  const rounded = Number.parseFloat(value.toPrecision(RESULT_PRECISION));
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Parser descendente recursivo.
 * Gramática:
 *   expression := term (('+' | '-') term)*
 *   term       := unary (('*' | '/' | '%') unary)*
 *   unary      := ('+' | '-') unary | primary
 *   primary    := number | '(' expression ')'
 * @param {Token[]} tokens
 * @returns {number}
 */
function parseTokens(tokens) {
  let position = 0;
  let depth = 0;

  const peek = () => tokens[position];
  const advance = () => tokens[position++];

  const isOperator = (token, operators) =>
    token !== undefined && token.type === 'operator' && operators.has(/** @type {string} */ (token.value));

  /** @returns {number} */
  function parseExpression() {
    let left = parseTerm();

    while (isOperator(peek(), ADDITIVE)) {
      const operator = /** @type {string} */ (advance().value);
      const right = parseTerm();
      left = operator === '+' ? left + right : left - right;
    }

    return left;
  }

  /** @returns {number} */
  function parseTerm() {
    let left = parseUnary();

    while (isOperator(peek(), MULTIPLICATIVE)) {
      const operator = /** @type {string} */ (advance().value);
      const right = parseUnary();

      if ((operator === '/' || operator === '%') && right === 0) {
        throw new DivisionByZeroError();
      }

      if (operator === '*') {
        left *= right;
      } else if (operator === '/') {
        left /= right;
      } else {
        left %= right;
      }
    }

    return left;
  }

  /** @returns {number} */
  function parseUnary() {
    const token = peek();

    if (isOperator(token, ADDITIVE)) {
      const operator = /** @type {string} */ (advance().value);
      const value = parseUnary();
      return operator === '-' ? -value : value;
    }

    return parsePrimary();
  }

  /** @returns {number} */
  function parsePrimary() {
    const token = advance();

    if (token === undefined) {
      throw new InvalidExpressionError('A expressão está incompleta.');
    }

    if (token.type === 'number') {
      return /** @type {number} */ (token.value);
    }

    if (token.value === '(') {
      depth += 1;
      if (depth > MAX_NESTING_DEPTH) {
        throw new InvalidExpressionError(
          `A expressão excede o número máximo de ${MAX_NESTING_DEPTH} níveis de parênteses.`,
        );
      }

      const value = parseExpression();
      const closing = advance();

      if (closing === undefined || closing.value !== ')') {
        throw new InvalidExpressionError('Os parênteses não estão balanceados.');
      }

      depth -= 1;
      return value;
    }

    throw new InvalidExpressionError(
      `Esperava um número ou "(" na posição ${token.position + 1}.`,
    );
  }

  const result = parseExpression();
  const trailing = peek();

  if (trailing !== undefined) {
    throw new InvalidExpressionError(
      `Elemento inesperado "${trailing.value}" na posição ${trailing.position + 1}.`,
    );
  }

  return result;
}

/**
 * Avalia uma expressão aritmética e devolve a expressão normalizada com o
 * respetivo resultado. Função pura — sem I/O, sem estado.
 *
 * Operadores suportados: `+`, `-`, `*`, `/`, `%` (resto) e parênteses.
 *
 * @param {string} rawExpression
 * @returns {{ expression: string, result: number }}
 * @throws {ValidationError} quando o input não é texto, está vazio ou excede o limite.
 * @throws {InvalidExpressionError} quando a sintaxe é inválida.
 * @throws {DivisionByZeroError} quando há divisão/módulo por zero.
 */
export function evaluateExpression(rawExpression) {
  if (typeof rawExpression !== 'string') {
    throw new ValidationError('A expressão deve ser texto.');
  }

  const expression = rawExpression.trim();

  if (expression === '') {
    throw new ValidationError('A expressão não pode estar vazia.');
  }

  if (expression.length > MAX_EXPRESSION_LENGTH) {
    throw new ValidationError(
      `A expressão não pode exceder ${MAX_EXPRESSION_LENGTH} caracteres.`,
    );
  }

  const tokens = tokenize(expression);
  const result = normalizeResult(parseTokens(tokens));

  return { expression, result };
}
