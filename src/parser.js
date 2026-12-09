/**
 * Parser da expressão introduzida pelo utilizador.
 *
 * Formato aceite: "<número> <operador> <número>" com espaçamento variável.
 * O parser valida apenas a forma da entrada; regras de domínio (ex.: divisão por
 * zero) pertencem ao módulo de operações.
 */

import { ERROR_CODES, createError } from './errors.js';
import { isSupportedOperator, normalizeOperator } from './operations.js';

/** Número decimal com sinal opcional e expoente opcional. */
const NUMBER_PATTERN = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

function failure(code, meta) {
  return { ok: false, error: createError(code, meta) };
}

/**
 * @param {string} token
 * @returns {number | null} valor numérico ou null se o token não for um número
 */
function parseOperand(token) {
  if (typeof token !== 'string' || !NUMBER_PATTERN.test(token)) {
    return null;
  }
  const value = Number(token);
  return Number.isFinite(value) ? value : null;
}

/**
 * Converte a linha introduzida pelo utilizador numa expressão.
 *
 * @param {string} input
 * @returns {{ ok: true, value: { left: number, operator: string, right: number } }
 *          | { ok: false, error: { code: string, meta: Record<string, unknown> } }}
 */
export function parseExpression(input) {
  const text = typeof input === 'string' ? input.trim() : '';

  if (text === '') {
    return failure(ERROR_CODES.EMPTY_INPUT);
  }

  const tokens = text.split(/\s+/);

  if (tokens.length < 3) {
    return failure(ERROR_CODES.MISSING_OPERAND, { tokens });
  }
  if (tokens.length > 3) {
    return failure(ERROR_CODES.INVALID_FORMAT, { tokens });
  }

  const [leftToken, operatorToken, rightToken] = tokens;

  if (!isSupportedOperator(operatorToken)) {
    return failure(ERROR_CODES.UNKNOWN_OPERATOR, { operator: operatorToken });
  }

  const left = parseOperand(leftToken);
  if (left === null) {
    return failure(ERROR_CODES.INVALID_OPERAND, { token: leftToken, side: 'left' });
  }

  const right = parseOperand(rightToken);
  if (right === null) {
    return failure(ERROR_CODES.INVALID_OPERAND, { token: rightToken, side: 'right' });
  }

  return { ok: true, value: { left, operator: normalizeOperator(operatorToken), right } };
}
