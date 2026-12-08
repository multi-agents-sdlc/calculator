export {
  CalculationError,
  DivisionByZeroError,
  InvalidOperandError,
  UnsupportedOperatorError,
  type CalculationErrorCode,
} from './domain/errors.js';
export {
  MAX_DIVISION_SCALE,
  addDecimals,
  divideDecimals,
  formatDecimal,
  isIntegerDecimal,
  multiplyDecimals,
  negateDecimal,
  normalize,
  parseDecimal,
  subtractDecimals,
  type Decimal,
  type DecimalInput,
} from './domain/decimal.js';
export {
  add,
  calculate,
  divide,
  multiply,
  subtract,
  type CalculationResult,
  type Operator,
} from './domain/calculator.js';
