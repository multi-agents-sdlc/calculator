import {
  DECIMAL_SEPARATORS,
  ErrorCode,
  ExpressionError,
} from './errors.js';

/** Operadores reconhecidos pelo domínio. `%` é o resto (módulo). */
export const SUPPORTED_OPERATORS = Object.freeze(['+', '-', '*', '/', '%']);

const SPACE_PATTERN = /\s/;
const OPERAND_TEXT_PATTERN = /[\p{L}\p{N}_]/u;

/**
 * @param {string} char
 * @returns {boolean}
 */
const isDigit = (char) => char >= '0' && char <= '9';

/**
 * @param {string} char
 * @returns {boolean}
 */
const isSupportedOperator = (char) => SUPPORTED_OPERATORS.includes(char);

/**
 * @param {string | undefined} char
 * @returns {boolean}
 */
const isDecimalSeparator = (char) =>
  typeof char === 'string' && DECIMAL_SEPARATORS.includes(char);

/**
 * @typedef {{ type: 'number', value: number, raw: string, position: number }} NumberToken
 * @typedef {{ type: 'operator', value: string, position: number }} OperatorToken
 * @typedef {NumberToken | OperatorToken} Token
 */

/**
 * Converte a expressão em tokens, validando cada carácter.
 *
 * Regras explícitas (documentadas, não implícitas):
 * - Um operando é composto só por dígitos ASCII com, no máximo, um separador
 *   decimal (`.` ou `,`) entre dígitos. `1e3`, `0x10`, `1.2.3`, `.5` e `12.`
 *   são rejeitados com `INVALID_TOKEN`, porque não pertencem ao domínio.
 * - Letras (e outros caracteres de texto) onde era esperado um número
 *   resultam em `INVALID_TOKEN` na posição do primeiro carácter inválido.
 * - Caracteres que parecem operadores mas não são suportados (`$`, `^`, `(`)
 *   resultam em `INVALID_OPERATOR`, também com a posição.
 * - Uma expressão vazia ou só com espaços resulta em `EMPTY_EXPRESSION`.
 *
 * @param {unknown} expression
 * @returns {Token[]}
 * @throws {ExpressionError} quando a entrada não é válida.
 */
export function tokenize(expression) {
  if (typeof expression !== 'string') {
    throw new ExpressionError(ErrorCode.EMPTY_EXPRESSION);
  }

  /** @type {Token[]} */
  const tokens = [];
  let index = 0;

  while (index < expression.length) {
    const char = expression[index];

    if (SPACE_PATTERN.test(char)) {
      index += 1;
      continue;
    }

    if (isDigit(char)) {
      const start = index;
      let raw = '';

      while (index < expression.length && isDigit(expression[index])) {
        raw += expression[index];
        index += 1;
      }

      if (isDecimalSeparator(expression[index])) {
        const separatorPosition = index;
        if (!isDigit(expression[index + 1] ?? '')) {
          throw new ExpressionError(ErrorCode.INVALID_TOKEN, {
            position: separatorPosition,
          });
        }
        raw += '.';
        index += 1;
        while (index < expression.length && isDigit(expression[index])) {
          raw += expression[index];
          index += 1;
        }
      }

      const next = expression[index];
      if (
        typeof next === 'string' &&
        !SPACE_PATTERN.test(next) &&
        !isSupportedOperator(next)
      ) {
        // Ex.: `1e3`, `12abc`, `1.2.3` — o número não termina aqui.
        throw new ExpressionError(ErrorCode.INVALID_TOKEN, { position: index });
      }

      tokens.push({
        type: 'number',
        value: Number(raw),
        raw,
        position: start,
      });
      continue;
    }

    if (isSupportedOperator(char)) {
      tokens.push({ type: 'operator', value: char, position: index });
      index += 1;
      continue;
    }

    if (isDecimalSeparator(char) || OPERAND_TEXT_PATTERN.test(char)) {
      // Texto onde era esperado um operando.
      throw new ExpressionError(ErrorCode.INVALID_TOKEN, { position: index });
    }

    throw new ExpressionError(ErrorCode.INVALID_OPERATOR, {
      position: index,
      operator: char,
    });
  }

  if (tokens.length === 0) {
    throw new ExpressionError(ErrorCode.EMPTY_EXPRESSION);
  }

  return tokens;
}
