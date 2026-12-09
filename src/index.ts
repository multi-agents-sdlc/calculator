/**
 * Ponto de entrada do núcleo de cálculo, reutilizável pela interface de consola
 * (subtask seguinte) e por outros consumidores.
 */

export {
  add,
  subtract,
  multiply,
  divide,
  calculate,
  isOperator,
  OPERATIONS,
  OPERATORS,
} from './domain/arithmetic.js';
export type { BinaryOperation, Operator } from './domain/arithmetic.js';

export { formatNumber } from './domain/format.js';

export {
  CalculatorError,
  DivisionByZeroError,
  InvalidOperandError,
  isCalculatorError,
  isDivisionByZeroError,
  isInvalidOperandError,
} from './domain/errors.js';
export type { CalculatorErrorCode } from './domain/errors.js';
