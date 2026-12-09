import {
  DivisionByZeroError,
  InvalidOperandError,
  UnknownOperationError,
} from './errors.js';

/** Identificadores estáveis das operações suportadas. */
export const Operation = Object.freeze({
  ADD: 'add',
  SUBTRACT: 'subtract',
  MULTIPLY: 'multiply',
  DIVIDE: 'divide',
});

/**
 * @typedef {Object} OperationDefinition
 * @property {string} label   Nome apresentado ao utilizador.
 * @property {string} symbol  Símbolo aritmético.
 * @property {(left: number, right: number) => number} apply
 */

/** @type {Record<string, OperationDefinition>} */
const DEFINITIONS = {
  [Operation.ADD]: {
    label: 'Adição',
    symbol: '+',
    apply: (left, right) => left + right,
  },
  [Operation.SUBTRACT]: {
    label: 'Subtração',
    symbol: '-',
    apply: (left, right) => left - right,
  },
  [Operation.MULTIPLY]: {
    label: 'Multiplicação',
    symbol: '×',
    apply: (left, right) => left * right,
  },
  [Operation.DIVIDE]: {
    label: 'Divisão',
    symbol: '÷',
    apply: (left, right) => {
      // -0 e 0 representam a mesma impossibilidade matemática.
      if (right === 0) {
        throw new DivisionByZeroError();
      }
      return left / right;
    },
  },
};

export const OPERATION_IDS = Object.freeze(Object.keys(DEFINITIONS));

/**
 * @param {string} operationId
 * @returns {OperationDefinition}
 */
export function getOperationDefinition(operationId) {
  if (!Object.prototype.hasOwnProperty.call(DEFINITIONS, operationId)) {
    throw new UnknownOperationError(String(operationId));
  }
  return DEFINITIONS[operationId];
}

/**
 * @param {unknown} value
 * @param {1 | 2} position
 * @returns {number}
 */
export function assertOperand(value, position) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new InvalidOperandError(position);
  }
  return value;
}

/**
 * Aplica uma operação aritmética a dois operandos já convertidos em número.
 *
 * Regras de negócio (independentes do transporte):
 * - ambos os operandos têm de ser números finitos;
 * - a divisão por zero é um erro de domínio recuperável.
 *
 * @param {string} operationId
 * @param {unknown} left
 * @param {unknown} right
 * @returns {number}
 */
export function calculate(operationId, left, right) {
  const definition = getOperationDefinition(operationId);
  const leftOperand = assertOperand(left, 1);
  const rightOperand = assertOperand(right, 2);
  return definition.apply(leftOperand, rightOperand);
}
