import { DomainError } from './errors.js';

/**
 * @typedef {object} Operation
 * @property {string} id Identificador estável da operação.
 * @property {string} symbol Símbolo matemático usado na apresentação do resultado.
 * @property {string} label Nome legível da operação.
 * @property {readonly [string, string]} operands Rótulos dos operandos pedidos ao utilizador.
 * @property {(a: number, b: number) => number} calculate Cálculo puro da operação.
 */

/**
 * Operações suportadas pela calculadora.
 * A ordem deste array define a numeração apresentada no menu.
 * @type {readonly Operation[]}
 */
export const OPERATIONS = Object.freeze([
  Object.freeze({
    id: 'add',
    symbol: '+',
    label: 'Soma',
    operands: Object.freeze(['A', 'B']),
    calculate: (/** @type {number} */ a, /** @type {number} */ b) => a + b,
  }),
  Object.freeze({
    id: 'subtract',
    symbol: '-',
    label: 'Subtracção',
    operands: Object.freeze(['A', 'B']),
    calculate: (/** @type {number} */ a, /** @type {number} */ b) => a - b,
  }),
  Object.freeze({
    id: 'multiply',
    symbol: '×',
    label: 'Multiplicação',
    operands: Object.freeze(['A', 'B']),
    calculate: (/** @type {number} */ a, /** @type {number} */ b) => a * b,
  }),
  Object.freeze({
    id: 'divide',
    symbol: '÷',
    label: 'Divisão',
    operands: Object.freeze(['Dividendo', 'Divisor']),
    calculate: (/** @type {number} */ a, /** @type {number} */ b) => {
      if (b === 0) {
        throw new DomainError('Não é possível dividir por zero.');
      }
      return a / b;
    },
  }),
]);

/**
 * Formata um número para apresentação, removendo ruído de vírgula flutuante.
 * @param {number} value
 * @returns {string}
 */
export function formatNumber(value) {
  if (!Number.isFinite(value)) {
    return String(value);
  }
  if (Number.isInteger(value)) {
    return String(value);
  }
  // toPrecision(12) elimina artefactos como 0.30000000000000004 -> 0.3.
  return String(Number.parseFloat(value.toPrecision(12)));
}
