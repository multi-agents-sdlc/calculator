import { DivisionByZeroError, InvalidOperationError } from '../errors/index.js';

/** Supported operations, part of the public contract (see docs/openapi.yaml). */
export const SUPPORTED_OPERATIONS = Object.freeze([
  'addition',
  'subtraction',
  'multiplication',
  'division',
]);

/** Maximum number of decimal places kept in a result. */
export const MAX_DECIMAL_PLACES = 10;

const DECIMAL_FACTOR = 10 ** MAX_DECIMAL_PLACES;

/**
 * Rounds a value to at most MAX_DECIMAL_PLACES decimals, which keeps binary
 * floating point noise out of the response (0.1 + 0.2 -> 0.3).
 *
 * @param {number} value
 * @returns {number}
 */
export function roundResult(value) {
  if (!Number.isFinite(value)) {
    return value;
  }

  const scaled = value * DECIMAL_FACTOR;
  if (!Number.isFinite(scaled)) {
    // Too large to scale without losing precision: keep the value as is.
    return value;
  }

  const rounded = Math.round(scaled) / DECIMAL_FACTOR;
  // Normalises -0 so clients never receive a negative zero.
  return rounded === 0 ? 0 : rounded;
}

/** @type {Readonly<Record<string, (left: number, right: number) => number>>} */
const ARITHMETIC = Object.freeze({
  addition: (left, right) => left + right,
  subtraction: (left, right) => left - right,
  multiplication: (left, right) => left * right,
  division: (left, right) => {
    if (right === 0) {
      throw new DivisionByZeroError();
    }
    return left / right;
  },
});

/**
 * @param {unknown} operation
 * @returns {operation is string}
 */
export function isSupportedOperation(operation) {
  return typeof operation === 'string' && Object.hasOwn(ARITHMETIC, operation);
}

/**
 * Applies the requested arithmetic operation to exactly two operands.
 *
 * @param {{ operation: string, operands: [number, number] }} calculation
 * @returns {{ operation: string, result: number }}
 * @throws {InvalidOperationError} when the operation is not supported.
 * @throws {DivisionByZeroError} when dividing by zero.
 */
export function calculate({ operation, operands }) {
  if (!isSupportedOperation(operation)) {
    throw new InvalidOperationError(operation, SUPPORTED_OPERATIONS);
  }

  const [left, right] = operands;
  const result = ARITHMETIC[operation](left, right);

  return { operation, result: roundResult(result) };
}
