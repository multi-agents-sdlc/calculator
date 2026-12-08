/**
 * Operações matemáticas fundamentais sobre o núcleo de precisão decimal.
 *
 * A divisão é a única operação com condição de erro de domínio (divisor zero);
 * devolve um resultado discriminado em vez de lançar uma exceção.
 */

import {
  DECIMAL_PRECISION,
  type Decimal,
  absolute,
  addDecimals,
  multiplyDecimals,
  normalize,
  powerOfTen,
  subtractDecimals,
} from './decimal.js';
import { type CalculationError, divisionByZeroError } from './errors.js';

export type Operation = 'add' | 'subtract' | 'multiply' | 'divide';

/** Símbolos usados pela interface, mapeados para a operação de domínio. */
export const OPERATION_SYMBOLS: Record<Operation, string> = {
  add: '+',
  subtract: '-',
  multiply: '×',
  divide: '÷',
};

export type OperationSuccess = { readonly ok: true; readonly value: Decimal };
export type OperationFailure = { readonly ok: false; readonly error: CalculationError };
export type OperationOutcome = OperationSuccess | OperationFailure;

/**
 * Divisão com deteção de divisor zero e arredondamento à precisão do produto.
 *
 * O quociente é calculado em aritmética inteira exata:
 *   |a| * 10^(scale(b) + precision) / (|b| * 10^scale(a))
 * e arredondado ("half away from zero") a `precision` casas decimais.
 */
export function divide(
  dividend: Decimal,
  divisor: Decimal,
  precision: number = DECIMAL_PRECISION,
): OperationOutcome {
  if (!Number.isInteger(precision) || precision < 0) {
    throw new RangeError(`Precisão inválida: ${precision}`);
  }

  if (divisor.coefficient === 0n) {
    return { ok: false, error: divisionByZeroError() };
  }

  const negative = dividend.coefficient < 0n !== divisor.coefficient < 0n;
  const numerator = absolute(dividend.coefficient) * powerOfTen(divisor.scale + precision);
  const denominator = absolute(divisor.coefficient) * powerOfTen(dividend.scale);

  let quotient = numerator / denominator;
  const remainder = numerator % denominator;
  if (remainder * 2n >= denominator) quotient += 1n;

  return {
    ok: true,
    value: normalize({ coefficient: negative ? -quotient : quotient, scale: precision }),
  };
}

/**
 * Aplica a operação pedida. Uniformiza o contrato: todas as operações devolvem
 * um resultado discriminado, mesmo as que não têm erros de domínio previstos.
 */
export function applyOperation(
  operation: Operation,
  operandA: Decimal,
  operandB: Decimal,
  precision: number = DECIMAL_PRECISION,
): OperationOutcome {
  switch (operation) {
    case 'add':
      return { ok: true, value: addDecimals(operandA, operandB) };
    case 'subtract':
      return { ok: true, value: subtractDecimals(operandA, operandB) };
    case 'multiply':
      return { ok: true, value: multiplyDecimals(operandA, operandB) };
    case 'divide':
      return divide(operandA, operandB, precision);
  }
}
