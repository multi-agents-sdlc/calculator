import { randomUUID } from 'node:crypto';
import { ValidationError } from '../domain/errors.js';
import { createCalculation, evaluateExpression } from '../domain/calculation.js';
import { assertHistoryRepository, compareCalculationsDesc } from './historyRepository.js';

export const DEFAULT_HISTORY_LIMIT = 20;
export const MAX_HISTORY_LIMIT = 100;

/**
 * Caso de uso do histórico: avaliar, persistir e listar cálculos por
 * utilizador. Não conhece HTTP nem o mecanismo de persistência.
 */
export class CalculationHistoryService {
  /**
   * @param {{
   *   repository: import('./historyRepository.js').HistoryRepository,
   *   clock?: () => Date,
   *   generateId?: () => string,
   * }} dependencies
   */
  constructor({ repository, clock = () => new Date(), generateId = () => randomUUID() }) {
    this.repository = assertHistoryRepository(repository);
    this.clock = clock;
    this.generateId = generateId;
  }

  /**
   * Avalia a expressão e guarda o cálculo (com timestamp) no histórico.
   *
   * @param {{ userId: string, expression: string }} input
   * @returns {Promise<import('./historyRepository.js').CalculationRecord>}
   */
  async recordCalculation({ userId, expression }) {
    const ownerId = assertUserId(userId);
    const result = evaluateExpression(expression);
    const calculation = createCalculation({
      id: this.generateId(),
      userId: ownerId,
      expression,
      result,
      createdAt: this.clock().toISOString(),
    });

    return this.repository.save(calculation);
  }

  /**
   * Lista o histórico paginado do utilizador, do mais recente para o mais antigo.
   *
   * @param {{ userId: string, limit?: number, offset?: number }} query
   * @returns {Promise<{
   *   items: ReadonlyArray<import('./historyRepository.js').CalculationRecord>,
   *   total: number,
   *   limit: number,
   *   offset: number,
   * }>}
   */
  async listHistory({ userId, limit = DEFAULT_HISTORY_LIMIT, offset = 0 }) {
    const ownerId = assertUserId(userId);
    const pageSize = assertIntegerInRange(limit, 1, MAX_HISTORY_LIMIT, 'limit');
    const pageOffset = assertIntegerInRange(offset, 0, Number.MAX_SAFE_INTEGER, 'offset');

    const { items, total } = await this.repository.listByUser(ownerId, {
      limit: pageSize,
      offset: pageOffset,
    });

    return {
      items: [...items].sort(compareCalculationsDesc),
      total,
      limit: pageSize,
      offset: pageOffset,
    };
  }
}

/**
 * @param {unknown} value
 * @returns {string}
 */
function assertUserId(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError('invalid_user_id', 'O identificador do utilizador é obrigatório.');
  }

  return value.trim();
}

/**
 * @param {unknown} value
 * @param {number} min
 * @param {number} max
 * @param {string} field
 * @returns {number}
 */
function assertIntegerInRange(value, min, max, field) {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new ValidationError(
      `invalid_${field}`,
      `O parâmetro "${field}" deve ser um inteiro entre ${min} e ${max}.`,
    );
  }

  return value;
}
