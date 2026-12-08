import { ErrorCode, ExpressionError } from './errors.js';

/**
 * @typedef {{ type: 'number', value: number, raw: string, position: number }} NumberToken
 * @typedef {{ type: 'operator', value: string, position: number }} OperatorToken
 * @typedef {NumberToken | OperatorToken} Token
 */

const ADDITIVE_OPERATORS = Object.freeze(['+', '-']);
const MULTIPLICATIVE_OPERATORS = Object.freeze(['*', '/', '%']);

/**
 * Avalia a lista de tokens com a precedência habitual:
 * `*`, `/`, `%` antes de `+`, `-`; associação à esquerda; `+`/`-` unários aceites.
 *
 * @param {Token[]} tokens
 * @returns {number}
 * @throws {ExpressionError} em expressões mal formadas ou divisão por zero.
 */
export function parse(tokens) {
  let cursor = 0;

  /**
   * @param {number} [offset]
   * @returns {Token | undefined}
   */
  const peek = (offset = 0) => tokens[cursor + offset];

  /**
   * @param {Token | undefined} token
   * @param {readonly string[]} operators
   * @returns {boolean}
   */
  const isOperator = (token, operators) =>
    token !== undefined && token.type === 'operator' && operators.includes(token.value);

  /** @returns {number} */
  const parseExpression = () => {
    let value = parseTerm();
    while (isOperator(peek(), ADDITIVE_OPERATORS)) {
      const operator = /** @type {OperatorToken} */ (tokens[cursor]);
      cursor += 1;
      const right = parseTerm();
      value = operator.value === '+' ? value + right : value - right;
    }
    return value;
  };

  /** @returns {number} */
  const parseTerm = () => {
    let value = parseFactor();
    while (isOperator(peek(), MULTIPLICATIVE_OPERATORS)) {
      const operator = /** @type {OperatorToken} */ (tokens[cursor]);
      cursor += 1;
      const right = parseFactor();
      if (operator.value !== '*') {
        if (right === 0) {
          throw new ExpressionError(ErrorCode.DIVISION_BY_ZERO, {
            position: operator.position,
            operator: operator.value,
          });
        }
        value = operator.value === '/' ? value / right : value % right;
      } else {
        value = value * right;
      }
    }
    return value;
  };

  /** @returns {number} */
  const parseFactor = () => {
    const token = peek();

    if (isOperator(token, ADDITIVE_OPERATORS)) {
      const unary = /** @type {OperatorToken} */ (token);
      cursor += 1;
      const value = parseFactor();
      return unary.value === '-' ? -value : value;
    }

    if (token === undefined) {
      const previous = tokens[tokens.length - 1];
      throw new ExpressionError(ErrorCode.MALFORMED_EXPRESSION, {
        position: previous ? previous.position : null,
        detail: 'falta um operando no fim da expressão',
      });
    }

    if (token.type !== 'number') {
      throw new ExpressionError(ErrorCode.MALFORMED_EXPRESSION, {
        position: token.position,
        detail: `operador "${token.value}" fora de contexto`,
      });
    }

    cursor += 1;
    return token.value;
  };

  const result = parseExpression();

  if (cursor < tokens.length) {
    const token = tokens[cursor];
    throw new ExpressionError(ErrorCode.MALFORMED_EXPRESSION, {
      position: token.position,
      detail: 'falta um operador entre os operandos',
    });
  }

  if (!Number.isFinite(result)) {
    // Nunca devolver Infinity/NaN ao utilizador.
    throw new ExpressionError(ErrorCode.RESULT_OVERFLOW);
  }

  return result;
}
