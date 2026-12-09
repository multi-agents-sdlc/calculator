import { InvalidExpressionError } from './errors.js';
import { isOperator } from './operations.js';

/**
 * Parser da expressão aceite pela calculadora de consola.
 *
 * Gramática: `<número> <operador> <número>`, em que `<número>` admite sinal
 * opcional e parte decimal com ponto (`-5`, `7.5`). Os espaços em torno do
 * operador são opcionais (`2+3` é aceite).
 */

/** Formato apresentado ao utilizador nas mensagens de erro e na ajuda. */
export const EXPRESSION_FORMAT = '<número> <operador> <número>';

const EXPRESSION_PATTERN = /^([+-]?\d+(?:\.\d+)?)\s*([+\-*/])\s*([+-]?\d+(?:\.\d+)?)$/;

/**
 * @typedef {object} Expression
 * @property {number} left
 * @property {string} operator
 * @property {number} right
 */

/**
 * @param {string} input linha introduzida pelo utilizador
 * @returns {Expression}
 * @throws {InvalidExpressionError} quando a entrada não respeita o formato
 */
export function parseExpression(input) {
  const text = typeof input === 'string' ? input.trim() : '';

  if (text === '') {
    throw new InvalidExpressionError(`a expressão está vazia; formato esperado ${EXPRESSION_FORMAT}`);
  }

  const match = EXPRESSION_PATTERN.exec(text);
  if (!match) {
    throw new InvalidExpressionError(`formato esperado ${EXPRESSION_FORMAT} (ex.: 2 + 3)`);
  }

  const [, rawLeft, operator, rawRight] = match;
  const left = Number(rawLeft);
  const right = Number(rawRight);

  if (!Number.isFinite(left) || !Number.isFinite(right)) {
    throw new InvalidExpressionError(`os operandos têm de ser números; formato esperado ${EXPRESSION_FORMAT}`);
  }

  if (!isOperator(operator)) {
    throw new InvalidExpressionError(`operador desconhecido "${operator}"; operadores suportados + - * /`);
  }

  return { left, operator, right };
}
