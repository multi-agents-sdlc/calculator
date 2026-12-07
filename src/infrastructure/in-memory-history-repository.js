import { compareEntries } from '../domain/history-entry.js';

/**
 * Adapter de persistência em memória.
 *
 * Implementa a porta `HistoryRepository` sem depender de framework ou de I/O.
 * Substituível por um adapter SQL/HTTP sem alterar a camada de aplicação.
 *
 * Nota de concorrência: as operações de remoção devolvem a entrada removida
 * (ou `null`), pelo que a decisão sobre "existia/não existia" é tomada dentro
 * do adapter e nunca fica dependente de uma leitura anterior.
 *
 * @typedef {Readonly<{ id: string, expression: string, result: string, createdAt: string }>} HistoryEntry
 */
export class InMemoryHistoryRepository {
  /** @type {Map<string, HistoryEntry>} */
  #entries = new Map();

  /**
   * @param {HistoryEntry} entry
   * @returns {Promise<HistoryEntry>}
   */
  async save(entry) {
    this.#entries.set(entry.id, entry);
    return entry;
  }

  /**
   * @returns {Promise<HistoryEntry[]>} entradas da mais antiga para a mais recente
   */
  async list() {
    return [...this.#entries.values()].sort(compareEntries);
  }

  /**
   * @param {string} id
   * @returns {Promise<HistoryEntry | null>}
   */
  async findById(id) {
    return this.#entries.get(id) ?? null;
  }

  /**
   * @param {string} id
   * @returns {Promise<HistoryEntry | null>} entrada removida ou null se não existia
   */
  async deleteById(id) {
    const entry = this.#entries.get(id);

    if (entry === undefined) {
      return null;
    }

    this.#entries.delete(id);
    return entry;
  }

  /**
   * Remove todas as entradas com `createdAt` estritamente anterior ao cutoff.
   *
   * @param {string} cutoffIso instante ISO-8601
   * @returns {Promise<HistoryEntry[]>} entradas removidas
   */
  async deleteOlderThan(cutoffIso) {
    const cutoff = Date.parse(cutoffIso);
    const removed = [];

    for (const entry of [...this.#entries.values()]) {
      if (Date.parse(entry.createdAt) < cutoff) {
        this.#entries.delete(entry.id);
        removed.push(entry);
      }
    }

    return removed.sort(compareEntries);
  }

  /**
   * @returns {Promise<HistoryEntry[]>} entradas removidas
   */
  async deleteAll() {
    const removed = [...this.#entries.values()];
    this.#entries.clear();
    return removed.sort(compareEntries);
  }
}
