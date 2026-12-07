import { compareCalculationsDesc } from '../../application/historyRepository.js';

/**
 * Adapter em memória. Usado nos testes (isolamento por teste) e para correr a
 * aplicação sem estado persistente (`HISTORY_STORE=memory`).
 */
export class InMemoryHistoryRepository {
  /** @type {Array<import('../../application/historyRepository.js').CalculationRecord>} */
  #records = [];

  /**
   * @param {import('../../application/historyRepository.js').CalculationRecord} calculation
   * @returns {Promise<import('../../application/historyRepository.js').CalculationRecord>}
   */
  async save(calculation) {
    this.#records.push({ ...calculation });
    return calculation;
  }

  /**
   * @param {string} userId
   * @param {{ limit: number, offset: number }} options
   * @returns {Promise<import('../../application/historyRepository.js').HistoryPage>}
   */
  async listByUser(userId, { limit, offset }) {
    const owned = this.#records
      .filter((record) => record.userId === userId)
      .sort(compareCalculationsDesc);

    return {
      items: owned.slice(offset, offset + limit).map((record) => ({ ...record })),
      total: owned.length,
    };
  }
}
