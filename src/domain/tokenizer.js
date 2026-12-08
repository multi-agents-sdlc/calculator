/**
 * Tokenizador de expressões aritméticas.
 *
 * Responsabilidade única: transformar texto em tokens com posição.
 * Qualquer carácter inesperado é convertido em erro de domínio com a posição
 * original no texto, para que a interface possa sinalizar onde falhou.
 */

import { invalidInputError, invalidOperatorError } from './errors.js';

/** Número decimal simples (`12`, `12.5`, `.5`). */
const NUMBER_PATTERN = /^(?:\d+(?:\.\d+)?|\.\d+)/;
const LETTER_PATTERN = /^\p{L}$/u;
const WHITESPACE_PATTERN = /^\s$/;

const OPERATOR_CHARS = new Set(['+', '-', '*', '/', '%']);
/** Caracteres que fazem parte de um operando mal escrito, não de um operador. */
const MALFORMED_NUMBER_CHARS = new Set(['.', ',']);

/**
 * @typedef {{ type: 'number', value: number, raw: string, position: number }
 *   | { type: 'operator', value: string, position: number }
 *   | { type: 'parenthesis', value: '(' | ')', position: number }} Token
 */

/**
 * @param {string} expression
 * @returns {Token[]}
 */
export function tokenize(expression) {
  /** @type {Token[]} */
  const tokens = [];
  let position = 0;

  while (position < expression.length) {
    const char = expression[position];

    if (WHITESPACE_PATTERN.test(char)) {
      position += 1;
      continue;
    }

    const numberMatch = NUMBER_PATTERN.exec(expression.slice(position));
    if (numberMatch) {
      const raw = numberMatch[0];
      const value = Number(raw);
      if (!Number.isFinite(value)) throw invalidInputError(position);
      tokens.push({ type: 'number', value, raw, position });
      position += raw.length;
      continue;
    }

    if (OPERATOR_CHARS.has(char)) {
      tokens.push({ type: 'operator', value: char, position });
      position += 1;
      continue;
    }

    if (char === '(' || char === ')') {
      tokens.push({ type: 'parenthesis', value: char, position });
      position += 1;
      continue;
    }

    // Texto onde se esperava um número (`abc + 2`) é erro de entrada.
    if (LETTER_PATTERN.test(char) || MALFORMED_NUMBER_CHARS.has(char)) {
      throw invalidInputError(position);
    }

    // Símbolo onde se esperava um operador (`5 $ 3`) é erro de operador.
    throw invalidOperatorError(char, position);
  }

  return tokens;
}
