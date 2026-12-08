/**
 * Caso de uso "efetuar cálculo": valida os operandos introduzidos pelo
 * utilizador, executa a operação e entrega o resultado já formatado.
 *
 * Uma única chamada conclui o cálculo (sem passos intermédios obrigatórios),
 * e a falha vem sempre em forma de erro tipado — nunca como exceção.
 */

import {
  DECIMAL_PRECISION,
  type Decimal,
  formatDecimal,
  parseDecimal,
} from './decimal.js';
import {
  type CalculationError,
  type OperandKey,
  invalidOperandError,
} from './errors.js';
import {
  OPERATION_SYMBOLS,
  type Operation,
  applyOperation,
} from './operations.js';

export interface CalculationSuccess {
  readonly ok: true;
  readonly operation: Operation;
  /** Símbolo da operação apresentado na interface ("÷", "×", "+", "-"). */
  readonly symbol: string;
  readonly operands: readonly [Decimal, Decimal];
  readonly value: Decimal;
  /** Texto pronto a apresentar, sem casas decimais supérfluas. */
  readonly display: string;
}

export interface CalculationFailure {
  readonly ok: false;
  readonly operation: Operation;
  readonly symbol: string;
  readonly error: CalculationError;
}

export type CalculationResult = CalculationSuccess | CalculationFailure;

function readOperand(raw: string, key: OperandKey): Decimal | CalculationError {
  const value = parseDecimal(raw);
  return value ?? invalidOperandError(key, raw);
}

function isCalculationError(value: Decimal | CalculationError): value is CalculationError {
  return typeof (value as CalculationError).code === 'string';
}

/**
 * Executa `operandA <operation> operandB` a partir dos textos introduzidos.
 *
 * - Valida cada operando e identifica o que falhou (A ou B).
 * - Devolve "Divisão por zero" quando o divisor é zero, sem resultado numérico.
 * - Arredonda resultados com dízima à precisão do produto.
 */
export function calculate(
  operation: Operation,
  operandA: string,
  operandB: string,
  precision: number = DECIMAL_PRECISION,
): CalculationResult {
  const symbol = OPERATION_SYMBOLS[operation];

  const first = readOperand(operandA, 'operandA');
  if (isCalculationError(first)) {
    return { ok: false, operation, symbol, error: first };
  }

  const second = readOperand(operandB, 'operandB');
  if (isCalculationError(second)) {
    return { ok: false, operation, symbol, error: second };
  }

  const outcome = applyOperation(operation, first, second, precision);
  if (!outcome.ok) {
    return { ok: false, operation, symbol, error: outcome.error };
  }

  return {
    ok: true,
    operation,
    symbol,
    operands: [first, second],
    value: outcome.value,
    display: formatDecimal(outcome.value),
  };
}
