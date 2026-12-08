/**
 * Catálogo fechado de operadores suportados.
 *
 * Este módulo é a ÚNICA fonte de verdade sobre os operadores válidos: a validação
 * de entrada, a lógica de cálculo e as mensagens apresentadas ao utilizador são
 * todas derivadas de `OPERATORS`. Adicionar um operador aqui é o único mecanismo
 * legítimo de o tornar suportado (evita alargamento silencioso por normalização).
 */

import { ERROR_CODES, ValidationError } from './errors.js';

/** Comprimento máximo do texto do utilizador repetido numa mensagem. */
const MAX_ECHO_LENGTH = 12;

const DIVISION_BY_ZERO_MESSAGE =
  'Não é possível dividir por zero. Introduz um divisor diferente de zero.';

function divide(left, right) {
  if (right === 0) {
    throw new ValidationError(ERROR_CODES.DIVISION_BY_ZERO, DIVISION_BY_ZERO_MESSAGE);
  }
  return left / right;
}

/**
 * @typedef {object} OperatorDefinition
 * @property {string} symbol símbolo aceite na entrada
 * @property {string} label nome legível da operação
 * @property {(left: number, right: number) => number} apply regra de cálculo
 */

/** @type {ReadonlyArray<OperatorDefinition>} */
export const OPERATORS = Object.freeze([
  Object.freeze({ symbol: '+', label: 'soma', apply: (left, right) => left + right }),
  Object.freeze({ symbol: '-', label: 'subtração', apply: (left, right) => left - right }),
  Object.freeze({ symbol: '*', label: 'multiplicação', apply: (left, right) => left * right }),
  Object.freeze({ symbol: '/', label: 'divisão', apply: divide }),
]);

/** Símbolos suportados, na ordem do catálogo. */
export const SUPPORTED_OPERATOR_SYMBOLS = Object.freeze(OPERATORS.map((operator) => operator.symbol));

/**
 * Texto com os operadores suportados, tal como deve aparecer nas mensagens
 * (ex.: "+ - * /").
 *
 * @returns {string}
 */
export function supportedOperatorsLabel() {
  return SUPPORTED_OPERATOR_SYMBOLS.join(' ');
}

/**
 * Texto pronto a usar dentro de uma frase (ex.: "+ , - , ...").
 *
 * @returns {string}
 */
function supportedOperatorsList() {
  return SUPPORTED_OPERATOR_SYMBOLS.join(', ');
}

/**
 * @param {unknown} symbol
 * @returns {OperatorDefinition | null}
 */
export function findOperator(symbol) {
  if (typeof symbol !== 'string') {
    return null;
  }
  return OPERATORS.find((operator) => operator.symbol === symbol) ?? null;
}

/**
 * @param {unknown} symbol
 * @returns {boolean}
 */
export function isSupportedOperator(symbol) {
  return findOperator(symbol) !== null;
}

/**
 * Prepara texto do utilizador para ser repetido numa mensagem sem quebrar a
 * apresentação (controla caracteres de controlo e comprimento excessivo).
 *
 * @param {unknown} value
 * @param {number} [maxLength]
 * @returns {string}
 */
export function sanitizeForMessage(value, maxLength = MAX_ECHO_LENGTH) {
  const raw = typeof value === 'string' ? value : value == null ? '' : String(value);
  // eslint-disable-next-line no-control-regex
  const cleaned = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  if (cleaned.length === 0) {
    return '(vazio)';
  }
  return cleaned.length <= maxLength ? cleaned : `${cleaned.slice(0, maxLength)}…`;
}

/**
 * @returns {string}
 */
export function operatorRequiredMessage() {
  return `O operador é obrigatório. Operadores suportados: ${supportedOperatorsList()}.`;
}

/**
 * Mensagem para operador inexistente ou não suportado: identifica o valor
 * recebido e lista exatamente os operadores do catálogo.
 *
 * @param {unknown} received
 * @returns {string}
 */
export function operatorInvalidMessage(received) {
  return `Operador "${sanitizeForMessage(received)}" inválido. Operadores suportados: ${supportedOperatorsList()}.`;
}
