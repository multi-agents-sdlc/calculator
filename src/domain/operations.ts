import { DivisionByZeroError, InvalidOperandError } from './errors.js';

/**
 * Número de operandos exigidos por uma operação.
 * Unária = 1 (ex.: raiz quadrada), binária = 2 (ex.: soma).
 */
export type Arity = 1 | 2;

export interface Operation {
  /** Identificador estável usado pela camada de aplicação. */
  readonly id: string;
  /** Nome apresentado ao utilizador. */
  readonly label: string;
  /** Símbolo matemático da operação. */
  readonly symbol: string;
  readonly arity: Arity;
  /** Assume que `operands.length === arity` e que todos são números finitos. */
  evaluate(operands: readonly number[]): number;
}

/**
 * Registo de operações suportadas. A ordem define a numeração do menu da CLI.
 */
export const OPERATIONS: readonly Operation[] = Object.freeze([
  {
    id: 'soma',
    label: 'Soma',
    symbol: '+',
    arity: 2,
    evaluate: (operands) => operands[0] + operands[1],
  },
  {
    id: 'subtracao',
    label: 'Subtração',
    symbol: '-',
    arity: 2,
    evaluate: (operands) => operands[0] - operands[1],
  },
  {
    id: 'multiplicacao',
    label: 'Multiplicação',
    symbol: '*',
    arity: 2,
    evaluate: (operands) => operands[0] * operands[1],
  },
  {
    id: 'divisao',
    label: 'Divisão',
    symbol: '/',
    arity: 2,
    evaluate: (operands) => {
      const divisor = operands[1];
      if (divisor === 0) {
        throw new DivisionByZeroError();
      }
      return operands[0] / divisor;
    },
  },
  {
    id: 'potencia',
    label: 'Potência',
    symbol: '^',
    arity: 2,
    evaluate: (operands) => operands[0] ** operands[1],
  },
  {
    id: 'raiz-quadrada',
    label: 'Raiz quadrada',
    symbol: '√',
    arity: 1,
    evaluate: (operands) => {
      const radicand = operands[0];
      if (radicand < 0) {
        throw new InvalidOperandError(
          'Erro: não é possível calcular a raiz quadrada de um número negativo.',
        );
      }
      return Math.sqrt(radicand);
    },
  },
]);

export function findOperation(operationId: string): Operation | undefined {
  return OPERATIONS.find((operation) => operation.id === operationId);
}
