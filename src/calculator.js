/**
 * Motor de cálculo + registo automático no histórico.
 *
 * A avaliação é uma recursive descent pura (sem `eval`), para que expressões
 * vindas do utilizador nunca sejam executadas como código.
 */

import { HistoryStore } from './history-store.js';

export class CalculationError extends Error {
  /**
   * @param {'EMPTY_EXPRESSION'|'INVALID_EXPRESSION'|'INVALID_NUMBER'|'DIVISION_BY_ZERO'|'INVALID_RESULT'} code
   * @param {string} message mensagem segura para mostrar ao utilizador
   */
  constructor(code, message) {
    super(message);
    this.name = 'CalculationError';
    this.code = code;
  }
}

const OPERATOR_SYMBOLS = new Map([
  ['×', '*'],
  ['x', '*'],
  ['÷', '/'],
  ['−', '-'],
  ['–', '-'],
]);

const NUMBER_PATTERN = /^(?:\d+(?:\.\d*)?|\.\d+)$/;

function normalize(input) {
  let source = String(input ?? '').replace(/\s+/g, '');
  for (const [symbol, replacement] of OPERATOR_SYMBOLS) {
    source = source.split(symbol).join(replacement);
  }
  return source;
}

/**
 * @param {string} input
 * @returns {string[]} tokens (números e operadores como strings)
 */
function tokenize(input) {
  const source = normalize(input);
  if (source === '') {
    throw new CalculationError('EMPTY_EXPRESSION', 'Introduz uma expressão para calcular.');
  }

  const tokens = [];
  let index = 0;
  while (index < source.length) {
    const char = source[index];

    if (/[0-9.]/.test(char)) {
      let literal = '';
      while (index < source.length && /[0-9.]/.test(source[index])) {
        literal += source[index];
        index += 1;
      }
      if (!NUMBER_PATTERN.test(literal)) {
        throw new CalculationError('INVALID_NUMBER', `Número inválido: ${literal}`);
      }
      tokens.push(literal);
      continue;
    }

    if ('+-*/()'.includes(char)) {
      tokens.push(char);
      index += 1;
      continue;
    }

    throw new CalculationError('INVALID_EXPRESSION', `Símbolo inesperado: ${char}`);
  }

  return tokens;
}

function roundFloatingPoint(value) {
  if (!Number.isFinite(value)) {
    throw new CalculationError('INVALID_RESULT', 'O resultado não é um número válido.');
  }
  if (Number.isInteger(value)) {
    return Object.is(value, -0) ? 0 : value;
  }
  // Corrige ruído binário (0.1 + 0.2) sem esconder precisão útil.
  const rounded = Number.parseFloat(value.toPrecision(12));
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Avalia uma expressão aritmética com precedência e parêntesis.
 *
 * @param {string} input
 * @returns {number}
 */
export function evaluate(input) {
  const tokens = tokenize(input);
  let position = 0;

  const peek = () => tokens[position];
  const next = () => tokens[position++];

  function parseExpression() {
    let value = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const operator = next();
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  }

  function parseTerm() {
    let value = parseUnary();
    while (peek() === '*' || peek() === '/') {
      const operator = next();
      const right = parseUnary();
      if (operator === '*') {
        value *= right;
      } else {
        if (right === 0) {
          throw new CalculationError('DIVISION_BY_ZERO', 'Não é possível dividir por zero.');
        }
        value /= right;
      }
    }
    return value;
  }

  function parseUnary() {
    if (peek() === '-') {
      next();
      return -parseUnary();
    }
    if (peek() === '+') {
      next();
      return parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary() {
    const token = next();
    if (token === undefined) {
      throw new CalculationError('INVALID_EXPRESSION', 'Expressão incompleta.');
    }
    if (token === '(') {
      const value = parseExpression();
      if (next() !== ')') {
        throw new CalculationError('INVALID_EXPRESSION', 'Parêntesis não fechado.');
      }
      return value;
    }
    if (token === ')') {
      throw new CalculationError('INVALID_EXPRESSION', 'Parêntesis inesperado.');
    }
    return Number(token);
  }

  const result = parseExpression();
  if (position !== tokens.length) {
    throw new CalculationError('INVALID_EXPRESSION', `Símbolo inesperado: ${tokens[position]}`);
  }
  return roundFloatingPoint(result);
}

export class Calculator {
  #history;
  #lastEntry = null;

  /**
   * @param {{history?: HistoryStore}} [options]
   */
  constructor({ history = new HistoryStore() } = {}) {
    this.#history = history;
  }

  get history() {
    return this.#history;
  }

  get lastEntry() {
    return this.#lastEntry;
  }

  /**
   * Calcula a expressão e guarda o cálculo no histórico.
   * Cálculos inválidos não são guardados.
   *
   * @param {string} expression
   * @returns {{expression: string, result: number, entry: object}}
   */
  calculate(expression) {
    const result = evaluate(expression);
    const trimmed = normalize(expression);
    const entry = this.#history.record({ expression: trimmed, result });
    this.#lastEntry = entry;
    return { expression: trimmed, result, entry };
  }
}
