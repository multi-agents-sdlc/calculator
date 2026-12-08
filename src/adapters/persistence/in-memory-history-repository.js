import { createCalculation } from '../../domain/calculation.js';

/**
 * Adapter em memória da porta do histórico.
 *
 * Usado em testes e como driver alternativo (`CALCULATOR_HISTORY_DRIVER=memory`)
 * quando se quer a aplicação sem estado em disco. Respeita o mesmo contrato do
 * adapter de ficheiro, incluindo o limite de registos e a ordenação
 * (mais recente primeiro).
 *
 * @param {{ maxEntries?: number, seed?: Array<import('../../domain/calculation.js').Calculation> }} [options]
 */
export function createInMemoryHistoryRepository({ maxEntries = 200, seed = [] } = {}) {
  /** @type {import('../../domain/calculation.js').Calculation[]} */
  let entries = seed.map((entry) => createCalculation(entry));

  return {
    /**
     * @param {import('../../domain/calculation.js').Calculation} calculation
     */
    async append(calculation) {
      const entry = createCalculation(calculation);
      entries = [entry, ...entries.filter((existing) => existing.id !== entry.id)]
        .slice(0, maxEntries);
      return entry;
    },

    /**
     * @param {{ limit: number, offset: number }} options
     */
    async list({ limit, offset }) {
      return {
        items: entries.slice(offset, offset + limit),
        total: entries.length,
      };
    },

    /**
     * @param {string} id
     */
    async findById(id) {
      return entries.find((entry) => entry.id === id) ?? null;
    },

    async clear() {
      const removed = entries.length;
      entries = [];
      return removed;
    },
  };
}
