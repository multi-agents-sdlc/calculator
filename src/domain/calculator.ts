/**
 * Caso de uso "executar operação": valida os operandos, aplica a operação
 * aritmética e devolve o resultado já normalizado.
 *
 * Não conhece UI, HTTP nem persistência — é consumível por qualquer camada.
 */

import {
  addDecimals,
  divideDecimals,
  formatDecimal,
  multiplyDecimals,
  parseDecimal,
  subtractDecimals,
  type Decimal,
  type DecimalInput,
} from './decimal.js';
import { UnsupportedOperatorError } from './errors.js';

export type Operator = 'add' | 'subtract' | 'multiply' | 'divide';

export interface CalculationResult {
  readonly operator: Operator;
  readonly value: Decimal;
  /** Representação canónica (`.` como separador, inteiros sem `,0`). */
  readonly formatted: string;
  /** `true` quando o resultado é um inteiro exato (ex.: `10 / 2`). */
  readonly isInteger: boolean;
}

const OPERATIONS: Record<Operator, (left: Decimal, right: Decimal) => Decimal> = {
  add: addDecimals,
  subtract: subtractDecimals,
  multiply: multiplyDecimals,
  divide: divideDecimals,
};

export function calculate(
  operator: Operator,
  leftInput: DecimalInput,
  rightInput: DecimalInput,
): CalculationResult {
  const apply = OPERATIONS[operator];

  if (typeof apply !== 'function') {
    throw new UnsupportedOperatorError(String(operator));
  }

  // A validação dos operandos precede a operação: nenhum resultado é calculado
  // quando algum dos operandos é inválido.
  const left = parseDecimal(leftInput);
  const right = parseDecimal(rightInput);
  const value = apply(left, right);

  return {
    operator,
    value,
    formatted: formatDecimal(value),
    isInteger: value.scale === 0,
  };
}

export function add(left: DecimalInput, right: DecimalInput): CalculationResult {
  return calculate('add', left, right);
}

export function subtract(left: DecimalInput, right: DecimalInput): CalculationResult {
  return calculate('subtract', left, right);
}

export function multiply(left: DecimalInput, right: DecimalInput): CalculationResult {
  return calculate('multiply', left, right);
}

export function divide(left: DecimalInput, right: DecimalInput): CalculationResult {
  return calculate('divide', left, right);
}
