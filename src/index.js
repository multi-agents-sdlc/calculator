/**
 * API pública do domínio da calculadora.
 */

export {
  ERROR_CODES,
  UNEXPECTED_ERROR_MESSAGE,
  ValidationError,
  toErrorCode,
  toFriendlyMessage,
} from './errors.js';

export {
  OPERATORS,
  SUPPORTED_OPERATOR_SYMBOLS,
  findOperator,
  isSupportedOperator,
  operatorInvalidMessage,
  operatorRequiredMessage,
  sanitizeForMessage,
  supportedOperatorsLabel,
} from './catalog.js';

export { OPERAND_LABELS, parseOperand, validateCalculationInput, validateOperator } from './validation.js';

export { calculate, formatResult } from './calculator.js';

export { createCalculatorSession } from './session.js';
