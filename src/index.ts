/**
 * API pública do núcleo de cálculo, consumida pela interface e pelos testes.
 */

export {
  OPERATORS,
  calculate,
  type CalculationFailure,
  type CalculationResult,
  type CalculationSuccess,
  type Operator,
} from './core/calculator';
export {
  DECIMAL_PRECISION,
  addDecimals,
  decimalPlaces,
  formatDecimal,
  normalizeDecimal,
} from './core/decimal';
export {
  CalculatorError,
  DivisionByZeroError,
  InvalidOperandError,
  OPERAND_LABELS,
  UnsupportedOperationError,
  type CalculatorErrorCode,
  type InvalidOperandReason,
  type OperandPosition,
} from './core/errors';
export { parseOperand } from './core/operand';
export { add, addition } from './core/operations/addition';
export type { BinaryOperation, BinaryOperatorSymbol } from './core/operations/operation';
