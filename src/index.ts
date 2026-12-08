/**
 * Superfície pública do núcleo de cálculo, consumida pelas tarefas de adição,
 * subtração, multiplicação e divisão e pela UI da calculadora.
 */

export {
  DECIMAL_PRECISION,
  MAX_MAGNITUDE,
  decimalToString,
  decimalToNumber,
  isDecimalZero,
  normalizeDecimal,
  parseDecimal,
  roundDecimal,
  type DecimalParseResult,
  type DecimalValue,
} from './core/decimal.js';

export {
  CALCULATION_ERROR_CODES,
  type CalculationError,
  type CalculationErrorCode,
  type CalculationErrorField,
  type CalculationErrorReason,
  type OperandField,
} from './core/errors.js';

export {
  OPERATIONS,
  SUPPORTED_OPERATORS,
  calculate,
  resolveOperator,
  type CalculationFailure,
  type CalculationInput,
  type CalculationOptions,
  type CalculationOutcome,
  type CalculationSuccess,
  type OperationContext,
  type OperationDefinition,
  type OperationEvaluator,
  type Operator,
} from './core/calculation.js';
