/**
 * Ponto de entrada do núcleo de cálculo.
 *
 * Coordena validação de operandos, despacho da operação e formatação do
 * resultado. Não conhece a interface (React/HTML) nem qualquer transporte: é
 * consumido pela UI e pelos testes através de um resultado discriminado.
 */

import { formatDecimal, normalizeDecimal } from './decimal';
import {
  CalculatorError,
  InvalidOperandError,
  UnsupportedOperationError,
  type OperandPosition,
} from './errors';
import { parseOperand } from './operand';
import { addition } from './operations/addition';
import type { BinaryOperation } from './operations/operation';

/** Operadores suportados actualmente pelo núcleo. */
export const OPERATORS = ['+'] as const;

export type Operator = (typeof OPERATORS)[number];

const OPERATIONS: Readonly<Record<Operator, BinaryOperation>> = {
  '+': addition,
};

/** Resultado bem-sucedido de um cálculo. */
export interface CalculationSuccess {
  readonly ok: true;
  readonly operator: Operator;
  readonly left: number;
  readonly right: number;
  /** Resultado numérico já normalizado. */
  readonly value: number;
  /** Resultado pronto a apresentar, sem casas decimais supérfluas. */
  readonly display: string;
}

/** Resultado com erro de domínio (operando inválido, operação não suportada). */
export interface CalculationFailure {
  readonly ok: false;
  readonly operator: string;
  readonly error: CalculatorError;
  /** Operandos rejeitados pela validação, por posição. */
  readonly invalidOperands: readonly OperandPosition[];
}

export type CalculationResult = CalculationSuccess | CalculationFailure;

/**
 * Executa uma operação binária a partir do input do utilizador.
 *
 * Devolve sempre um resultado discriminado: a interface decide como apresentar
 * sucesso ou erro sem ter de capturar excepções. Uma única chamada conclui o
 * cálculo.
 */
export function calculate(operator: string, leftRaw: string | number, rightRaw: string | number): CalculationResult {
  const operation = findOperation(operator);

  if (operation === undefined) {
    return {
      ok: false,
      operator,
      error: new UnsupportedOperationError(operator),
      invalidOperands: [],
    };
  }

  const parsed: { left?: number; right?: number } = {};
  const invalidOperands: OperandPosition[] = [];
  const errors: InvalidOperandError[] = [];

  (['left', 'right'] as const).forEach((position) => {
    try {
      parsed[position] = parseOperand(position === 'left' ? leftRaw : rightRaw, position);
    } catch (error) {
      if (!(error instanceof InvalidOperandError)) {
        throw error;
      }

      invalidOperands.push(position);
      errors.push(error);
    }
  });

  const firstError = errors[0];

  if (firstError !== undefined || parsed.left === undefined || parsed.right === undefined) {
    return {
      ok: false,
      operator,
      error: firstError ?? new CalculatorError('INVALID_OPERAND', 'Operando inválido.'),
      invalidOperands,
    };
  }

  try {
    const value = normalizeDecimal(operation.apply(parsed.left, parsed.right));

    return {
      ok: true,
      operator,
      left: parsed.left,
      right: parsed.right,
      value,
      display: formatDecimal(value),
    };
  } catch (error) {
    if (!(error instanceof CalculatorError)) {
      throw error;
    }

    return { ok: false, operator, error, invalidOperands: [] };
  }
}

function findOperation(operator: string): BinaryOperation | undefined {
  return (OPERATIONS as Readonly<Record<string, BinaryOperation | undefined>>)[operator];
}
