/**
 * API pública do núcleo de cálculo da calculadora.
 *
 * A interface consome `calculate` (resultado discriminado, sem exceções) e
 * apresenta `formatted`; os testes e composições usam `multiply`/`operate`.
 */

export {
  DEFAULT_DECIMAL_PRECISION,
  formatDecimal,
  normalizeDecimal,
} from "./core/decimal";
export {
  CalculationError,
  OPERAND_LABEL,
  type CalculationErrorCode,
  type CalculationErrorDetails,
  type OperandPosition,
} from "./core/errors";
export {
  ADDITION,
  DIVISION,
  MULTIPLICATION,
  OPERATIONS,
  SUBTRACTION,
  findOperation,
  getOperation,
  multiply,
  operate,
  operationSymbols,
  type OperationDefinition,
  type OperationSymbol,
} from "./core/operations";
export {
  calculate,
  calculateValue,
  parseOperand,
  type CalculationFailure,
  type CalculationOptions,
  type CalculationOutcome,
  type CalculationRequest,
  type CalculationSuccess,
  type OperandInput,
} from "./core/calculator";
