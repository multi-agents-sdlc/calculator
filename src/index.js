/**
 * Ponto de entrada público da calculadora.
 *
 * @example
 * import { evaluateExpression, formatResult } from 'calculator';
 * formatResult(evaluateExpression('5 / 0'));
 * // => 'Erro: divisão por zero não é permitida'
 */

export {
  ERROR_CODES,
  ERROR_MESSAGES,
  SUPPORTED_OPERATORS,
  ANNOUNCED_OPERATORS,
  CalculatorError,
} from './domain/errors.js';

export { evaluate } from './domain/evaluator.js';
export { evaluateExpression, formatResult } from './application/evaluate-expression.js';
