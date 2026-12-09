/**
 * Regras de cálculo: as quatro operações aritméticas básicas e formatação do resultado.
 *
 * Todas as funções devolvem um resultado discriminado ({ ok: true, value } ou
 * { ok: false, error }) em vez de lançar exceções, para que o chamador (CLI) possa
 * continuar a interagir com o utilizador depois de uma falha de domínio.
 */

import { ERROR_CODES, createError } from './errors.js';

/** Operadores canónicos aceites. */
export const SUPPORTED_OPERATORS = Object.freeze(['+', '-', '*', '/']);

/** Grafias alternativas toleradas na entrada e normalizadas para o operador canónico. */
const OPERATOR_ALIASES = Object.freeze({
  x: '*',
  X: '*',
  '×': '*',
  '÷': '/',
  ':': '/',
});

/** Número de casas decimais usado para remover ruído de vírgula flutuante. */
const MAX_DECIMALS = 10;

const OPERATIONS = Object.freeze({
  '+': (left, right) => left + right,
  '-': (left, right) => left - right,
  '*': (left, right) => left * right,
  '/': (left, right) => left / right,
});

/**
 * @param {string} operator
 * @returns {string} operador canónico (ou o valor original se não houver alias)
 */
export function normalizeOperator(operator) {
  return OPERATOR_ALIASES[operator] ?? operator;
}

/**
 * @param {string} operator
 * @returns {boolean}
 */
export function isSupportedOperator(operator) {
  return SUPPORTED_OPERATORS.includes(normalizeOperator(operator));
}

function failure(code, meta) {
  return { ok: false, error: createError(code, meta) };
}

/**
 * Aplica uma operação aritmética.
 *
 * @param {string} operator operador (canónico ou alias)
 * @param {number} left
 * @param {number} right
 * @returns {{ ok: true, value: number } | { ok: false, error: { code: string, meta: Record<string, unknown> } }}
 */
export function applyOperation(operator, left, right) {
  const normalized = normalizeOperator(operator);

  if (!isSupportedOperator(normalized)) {
    return failure(ERROR_CODES.UNKNOWN_OPERATOR, { operator });
  }
  if (!Number.isFinite(left)) {
    return failure(ERROR_CODES.INVALID_OPERAND, { token: left, side: 'left' });
  }
  if (!Number.isFinite(right)) {
    return failure(ERROR_CODES.INVALID_OPERAND, { token: right, side: 'right' });
  }
  // Divisão por zero é erro de domínio: nunca devolve "Infinity" nem "NaN".
  if (normalized === '/' && right === 0) {
    return failure(ERROR_CODES.DIVISION_BY_ZERO);
  }

  const value = OPERATIONS[normalized](left, right);
  if (!Number.isFinite(value)) {
    return failure(ERROR_CODES.RESULT_OUT_OF_RANGE);
  }
  return { ok: true, value };
}

export function add(left, right) {
  return applyOperation('+', left, right);
}

export function subtract(left, right) {
  return applyOperation('-', left, right);
}

export function multiply(left, right) {
  return applyOperation('*', left, right);
}

export function divide(left, right) {
  return applyOperation('/', left, right);
}

/**
 * Formata um resultado numérico com separador decimal "." e sem arredondamento
 * silencioso para inteiro (7.5 / 2 -> "3.75"). O ruído binário do IEEE-754 é
 * removido (0.1 + 0.2 -> "0.3") sem truncar casas decimais significativas.
 *
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`Não é possível formatar o valor: ${String(value)}`);
  }
  const normalized = Number(value.toFixed(MAX_DECIMALS));
  if (Object.is(normalized, -0)) {
    return '0';
  }
  return String(normalized);
}
