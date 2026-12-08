/**
 * Avaliador de expressões aritméticas (parser descendente recursivo).
 *
 * Gramática:
 *   expressao  := termo (('+' | '-') termo)*
 *   termo      := unario (('*' | '/' | '%') unario)*
 *   unario     := ('+' | '-') unario | primario
 *   primario   := numero | '(' expressao ')'
 *
 * Invariante central: divisão e resto com divisor zero são intercetados *antes*
 * de a operação ser executada. O domínio nunca produz `Infinity`/`NaN` nem
 * propaga uma exceção nativa (`RangeError`, `TypeError`, ...) ao chamador —
 * lança sempre `CalculatorError` com código estável.
 *
 * O avaliador é puro: cada chamada cria o seu próprio estado de parsing, pelo que
 * um erro anterior não contamina a avaliação seguinte.
 */

import {
  divisionByZeroError,
  invalidOperatorError,
  invalidSyntaxError,
  notFiniteError,
} from './errors.js';
import { tokenize } from './tokenizer.js';

const ADDITIVE_OPERATORS = new Set(['+', '-']);
const MULTIPLICATIVE_OPERATORS = new Set(['*', '/', '%']);

/**
 * @param {string} expression
 * @returns {number} resultado finito
 * @throws {import('./errors.js').CalculatorError} erro de domínio
 */
export function evaluate(expression) {
  const tokens = tokenize(expression);
  if (tokens.length === 0) throw invalidSyntaxError(0);

  const parser = createParser(tokens);
  const value = parser.parseExpression();

  if (!parser.isAtEnd()) {
    throw invalidSyntaxError(parser.peek().position);
  }

  return assertFinite(value);
}

/**
 * @param {import('./tokenizer.js').Token[]} tokens
 */
function createParser(tokens) {
  let index = 0;

  const isAtEnd = () => index >= tokens.length;
  const peek = () => tokens[index];
  const next = () => tokens[index++];

  /** Posição a reportar quando a expressão termina inesperadamente. */
  function endPosition() {
    if (tokens.length === 0) return 0;
    const last = tokens[tokens.length - 1];
    const width = typeof last.raw === 'string' ? last.raw.length : 1;
    return last.position + width;
  }

  function parseExpression() {
    let left = parseTerm();
    while (!isAtEnd() && peek().type === 'operator' && ADDITIVE_OPERATORS.has(peek().value)) {
      const operatorToken = next();
      const right = parseTerm();
      left = applyOperator(operatorToken, left, right);
    }
    return left;
  }

  function parseTerm() {
    let left = parseUnary();
    while (!isAtEnd() && peek().type === 'operator' && MULTIPLICATIVE_OPERATORS.has(peek().value)) {
      const operatorToken = next();
      // O divisor pode vir de uma subexpressão: `5 / (3 - 3)`.
      const right = parseUnary();
      left = applyOperator(operatorToken, left, right);
    }
    return left;
  }

  function parseUnary() {
    if (!isAtEnd() && peek().type === 'operator' && ADDITIVE_OPERATORS.has(peek().value)) {
      const operatorToken = next();
      const operand = parseUnary();
      return operatorToken.value === '-' ? -operand : operand;
    }
    return parsePrimary();
  }

  function parsePrimary() {
    if (isAtEnd()) throw invalidSyntaxError(endPosition());

    const token = peek();
    if (token.type === 'number') {
      next();
      return token.value;
    }

    if (token.type === 'parenthesis' && token.value === '(') {
      next();
      const value = parseExpression();
      if (isAtEnd() || peek().type !== 'parenthesis' || peek().value !== ')') {
        throw invalidSyntaxError(isAtEnd() ? endPosition() : peek().position);
      }
      next();
      return value;
    }

    throw invalidSyntaxError(token.position);
  }

  return { parseExpression, isAtEnd, peek };
}

/**
 * Garante que nenhum resultado não finito escapa do domínio.
 * @param {number} value
 * @returns {number}
 */
function assertFinite(value) {
  if (!Number.isFinite(value)) throw notFiniteError();
  return value;
}

/**
 * @param {{ type: 'operator', value: string, position: number, raw?: string }} token
 * @param {number} left
 * @param {number} right
 * @returns {number}
 */
function applyOperator(token, left, right) {
  switch (token.value) {
    case '+':
      return assertFinite(left + right);
    case '-':
      return assertFinite(left - right);
    case '*':
      return assertFinite(left * right);
    case '/':
      if (isZero(right)) throw divisionByZeroError({ operator: '/', position: token.position });
      return assertFinite(left / right);
    case '%':
      if (isZero(right)) throw divisionByZeroError({ operator: '%', position: token.position });
      return assertFinite(left % right);
    default:
      throw invalidOperatorError(token.value, token.position);
  }
}

/**
 * `0`, `-0` e `0.0` são todos divisor zero.
 * @param {number} value
 */
function isZero(value) {
  return value === 0;
}
