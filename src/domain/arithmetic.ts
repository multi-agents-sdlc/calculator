/**
 * Núcleo funcional da calculadora: as quatro operações aritméticas básicas.
 *
 * Contrato:
 * - Entradas: dois operandos `number` finitos (IEEE 754, dupla precisão).
 * - Saídas: `number` finito, sem arredondamento nem conversão para inteiro.
 * - Erros: `DivisionByZeroError` quando o divisor é zero e
 *   `InvalidOperandError` quando um operando não é um número finito.
 *
 * Este módulo é puro: não faz parsing de texto, não escreve na consola e não
 * depende de I/O. A formatação de saída vive em `./format.ts`.
 */

import { DivisionByZeroError, InvalidOperandError } from './errors.js';

/** Operadores aritméticos suportados. */
export type Operator = '+' | '-' | '*' | '/';

/** Lista canónica de operadores suportados (ordem de apresentação). */
export const OPERATORS = ['+', '-', '*', '/'] as const satisfies readonly Operator[];

/** Assinatura de uma operação binária. */
export type BinaryOperation = (left: number, right: number) => number;

/** Identificadores dos operandos usados nas mensagens de erro. */
type OperandSide = 'left' | 'right';

/**
 * Valida o contrato de um operando.
 *
 * @throws {InvalidOperandError} quando o valor não é um número finito.
 */
function assertFiniteNumber(value: unknown, side: OperandSide): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new InvalidOperandError(side, value);
  }
  return value;
}

/** Soma de dois operandos. */
export function add(left: number, right: number): number {
  return assertFiniteNumber(left, 'left') + assertFiniteNumber(right, 'right');
}

/** Diferença entre dois operandos (`left - right`). */
export function subtract(left: number, right: number): number {
  return assertFiniteNumber(left, 'left') - assertFiniteNumber(right, 'right');
}

/** Produto de dois operandos. */
export function multiply(left: number, right: number): number {
  return assertFiniteNumber(left, 'left') * assertFiniteNumber(right, 'right');
}

/**
 * Quociente de dois operandos (`left / right`).
 *
 * @throws {DivisionByZeroError} quando `right` é zero (incluindo `-0`).
 *   Nunca devolve `Infinity` nem `NaN`.
 */
export function divide(left: number, right: number): number {
  const dividend = assertFiniteNumber(left, 'left');
  const divisor = assertFiniteNumber(right, 'right');

  if (divisor === 0) {
    throw new DivisionByZeroError(divisor);
  }

  return dividend / divisor;
}

/** Tabela de operações indexada pelo operador. */
export const OPERATIONS: Readonly<Record<Operator, BinaryOperation>> = {
  '+': add,
  '-': subtract,
  '*': multiply,
  '/': divide,
};

/** Type guard para um operador suportado. */
export function isOperator(value: unknown): value is Operator {
  return (
    typeof value === 'string' && (OPERATORS as readonly string[]).includes(value)
  );
}

/**
 * Aplica a operação identificada por `operator` aos operandos indicados.
 *
 * @throws {InvalidOperandError} quando o operador ou um operando é inválido.
 * @throws {DivisionByZeroError} quando a operação é `/` e o divisor é zero.
 */
export function calculate(
  left: number,
  operator: Operator,
  right: number,
): number {
  if (!isOperator(operator)) {
    throw new InvalidOperandError('operator', operator);
  }

  return OPERATIONS[operator](left, right);
}
