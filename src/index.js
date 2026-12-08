/**
 * Ponto de entrada público partilhado por todos os transportes (CLI, API, UI).
 * Qualquer nova camada deve importar daqui — nunca duplicar mensagens de erro.
 */

export {
  ERROR_CATALOG,
  ERROR_CODES,
  InputError,
  SUPPORTED_OPERATORS,
  SUPPORTED_OPERATORS_TEXT,
  formatErrorMessage,
  isKnownErrorCode,
  messageFor,
  sanitizeForDisplay,
  toPublicError,
} from "./errors.js";

export {
  OPERAND_FIELDS,
  isEmptyInput,
  parseNumericValue,
  parseOperand,
  parseOperator,
  validateCalculationInput,
} from "./validation.js";

export { OPERATIONS, calculate, evaluate } from "./calculator.js";

export { CalculatorSession } from "./session.js";

export { runCli } from "./cli.js";
