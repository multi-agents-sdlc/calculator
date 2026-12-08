import { ValidationError } from './errors.js';

/**
 * @typedef {Readonly<{
 *   id: string,
 *   expression: string,
 *   result: number,
 *   createdAt: string,
 * }>} Calculation
 */

/**
 * Cria e valida um cálculo do histórico.
 *
 * O registo é imutável: uma vez persistido, um cálculo é um facto histórico e
 * não deve ser alterado (o histórico é append-only).
 *
 * @param {{ id: string, expression: string, result: number, createdAt: string }} input
 * @returns {Calculation}
 * @throws {ValidationError}
 */
export function createCalculation({ id, expression, result, createdAt }) {
  if (typeof id !== 'string' || id.trim() === '') {
    throw new ValidationError('O identificador do cálculo é obrigatório.');
  }

  if (typeof expression !== 'string' || expression.trim() === '') {
    throw new ValidationError('A expressão do cálculo é obrigatória.');
  }

  if (typeof result !== 'number' || !Number.isFinite(result)) {
    throw new ValidationError('O resultado do cálculo deve ser um número finito.');
  }

  if (typeof createdAt !== 'string' || Number.isNaN(Date.parse(createdAt))) {
    throw new ValidationError('A data do cálculo deve ser uma data ISO 8601 válida.');
  }

  return Object.freeze({
    id: id.trim(),
    expression: expression.trim(),
    result,
    createdAt,
  });
}
