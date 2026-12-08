/**
 * Operação de adição.
 *
 * Âmbito: somar dois operandos inteiros, decimais, positivos, negativos e zero,
 * devolvendo o resultado através da normalização decimal do núcleo.
 */

import { addDecimals } from '../decimal';
import type { BinaryOperation } from './operation';

export const addition: BinaryOperation = {
  symbol: '+',
  label: 'adição',
  apply: (left: number, right: number): number => addDecimals(left, right),
};

/**
 * Adição dos operandos já normalizados.
 * Atalho usado pelos testes e por chamadores que validam as entradas antes.
 */
export function add(left: number, right: number): number {
  return addition.apply(left, right);
}
