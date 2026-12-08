import { randomUUID } from 'node:crypto';
import { createCalculation } from '../domain/calculation.js';
import { evaluateExpression } from '../domain/expression.js';
import { ValidationError } from '../domain/errors.js';

/**
 * @typedef {import('../domain/calculation.js').Calculation} Calculation
 *
 * @typedef {object} HistoryPage
 * @property {Calculation[]} items
 * @property {number} total
 *
 * Porta (interface) do repositório de histórico. Qualquer adapter — ficheiro,
 * memória, base de dados — implementa estas quatro operações e devolve os
 * cálculos já como modelo de domínio.
 *
 * @typedef {object} CalculationHistoryRepository
 * @property {(calculation: Calculation) => Promise<Calculation>} append
 * @property {(options: { limit: number, offset: number }) => Promise<HistoryPage>} list
 * @property {(id: string) => Promise<Calculation | null>} findById
 * @property {() => Promise<number>} clear
 */

export const DEFAULT_LIMIT = 20;
export const MAX_LIMIT = 100;

/**
 * @param {{ limit?: unknown, offset?: unknown }} [options]
 * @returns {{ limit: number, offset: number }}
 */
function parsePagination({ limit, offset } = {}) {
  const parsedLimit = limit === undefined || limit === null || limit === ''
    ? DEFAULT_LIMIT
    : Number(limit);

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > MAX_LIMIT) {
    throw new ValidationError(
      `O parâmetro "limit" deve ser um inteiro entre 1 e ${MAX_LIMIT}.`,
    );
  }

  const parsedOffset = offset === undefined || offset === null || offset === ''
    ? 0
    : Number(offset);

  if (!Number.isInteger(parsedOffset) || parsedOffset < 0) {
    throw new ValidationError('O parâmetro "offset" deve ser um inteiro maior ou igual a 0.');
  }

  return { limit: parsedLimit, offset: parsedOffset };
}

/**
 * Casos de uso da calculadora com histórico persistido.
 *
 * A camada de aplicação coordena domínio + persistência. Não conhece HTTP nem
 * detalhes de armazenamento — apenas a porta `historyRepository`.
 *
 * @param {{
 *   historyRepository: CalculationHistoryRepository,
 *   clock?: () => Date,
 *   idGenerator?: () => string,
 *   logger?: Pick<Console, 'error'>,
 * }} dependencies
 */
export function createCalculatorService({
  historyRepository,
  clock = () => new Date(),
  idGenerator = () => randomUUID(),
  logger = console,
} = /** @type {any} */ ({})) {
  if (!historyRepository || typeof historyRepository.append !== 'function') {
    throw new Error('historyRepository é obrigatório e deve implementar a porta do histórico.');
  }

  /**
   * Avalia a expressão e persiste o cálculo no histórico.
   *
   * A falha de persistência não invalida o resultado: o cálculo é devolvido
   * com `stored: false` para que o cliente saiba que o histórico não foi
   * atualizado (o erro é registado, nunca silenciado).
   *
   * @param {string} rawExpression
   * @returns {Promise<{ calculation: Calculation, stored: boolean }>}
   */
  async function calculate(rawExpression) {
    const { expression, result } = evaluateExpression(rawExpression);

    const calculation = createCalculation({
      id: idGenerator(),
      expression,
      result,
      createdAt: clock().toISOString(),
    });

    try {
      await historyRepository.append(calculation);
      return { calculation, stored: true };
    } catch (error) {
      logger.error?.('[calculator] falha ao persistir o histórico', {
        code: /** @type {any} */ (error)?.code ?? 'UNKNOWN',
      });
      return { calculation, stored: false };
    }
  }

  /**
   * Lista o histórico, do mais recente para o mais antigo.
   * @param {{ limit?: unknown, offset?: unknown }} [options]
   * @returns {Promise<{ items: Calculation[], total: number, limit: number, offset: number }>}
   */
  async function listHistory(options = {}) {
    const { limit, offset } = parsePagination(options);
    const { items, total } = await historyRepository.list({ limit, offset });
    return { items, total, limit, offset };
  }

  /**
   * @param {string} id
   * @returns {Promise<Calculation | null>}
   */
  async function getHistoryEntry(id) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new ValidationError('O identificador do cálculo é obrigatório.');
    }

    return historyRepository.findById(id.trim());
  }

  /**
   * Remove todos os registos do histórico.
   * @returns {Promise<{ removed: number }>}
   */
  async function clearHistory() {
    const removed = await historyRepository.clear();
    return { removed };
  }

  return { calculate, listHistory, getHistoryEntry, clearHistory };
}
