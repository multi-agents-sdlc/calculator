import { randomUUID } from 'node:crypto';

import { NotFoundError, ValidationError } from '../domain/errors.js';
import { compareEntries, createHistoryEntry, normalizeId, toIsoTimestamp } from '../domain/history-entry.js';

/**
 * Caso de uso do histórico de cálculos.
 *
 * - `record` guarda um cálculo efetuado (critério de aceitação da #46).
 * - `delete`, `deleteMany`, `deleteOlderThan` e `clear` removem cálculos
 *   antigos do histórico (critério de aceitação desta task).
 *
 * A camada não conhece framework nem storage: recebe a porta `repository`.
 */
export class CalculationHistoryService {
  /** @type {{ save: Function, list: Function, findById: Function, deleteById: Function, deleteOlderThan: Function, deleteAll: Function }} */
  #repository;

  /** @type {() => Date | string} */
  #now;

  /** @type {() => string} */
  #generateId;

  /**
   * @param {{
   *   repository: { save: Function, list: Function, findById: Function, deleteById: Function, deleteOlderThan: Function, deleteAll: Function },
   *   now?: () => Date | string,
   *   generateId?: () => string,
   * }} deps
   */
  constructor({ repository, now = () => new Date(), generateId = () => randomUUID() } = /** @type {any} */ ({})) {
    if (repository === undefined || repository === null) {
      throw new ValidationError('O repositório do histórico é obrigatório.', 'repository');
    }

    this.#repository = repository;
    this.#now = now;
    this.#generateId = generateId;
  }

  /**
   * Guarda o cálculo efetuado pelo utilizador.
   *
   * @param {{ id?: unknown, expression?: unknown, result?: unknown, createdAt?: unknown }} calculation
   * @returns {Promise<Readonly<{ id: string, expression: string, result: string, createdAt: string }>>}
   */
  async record(calculation) {
    const entry = createHistoryEntry(calculation, { now: this.#now, generateId: this.#generateId });
    return this.#repository.save(entry);
  }

  /**
   * @returns {Promise<Array<Readonly<{ id: string, expression: string, result: string, createdAt: string }>>>}
   */
  async list() {
    const entries = await this.#repository.list();
    return [...entries].sort(compareEntries);
  }

  /**
   * @param {unknown} id
   */
  async getById(id) {
    const entryId = normalizeId(id);
    const entry = await this.#repository.findById(entryId);

    if (entry === null || entry === undefined) {
      throw new NotFoundError(entryId);
    }

    return entry;
  }

  /**
   * Remove um cálculo do histórico.
   *
   * @param {unknown} id
   * @returns {Promise<Readonly<{ id: string, expression: string, result: string, createdAt: string }>>} entrada removida
   * @throws {ValidationError} id em falta ou com formato inválido
   * @throws {NotFoundError} cálculo inexistente
   */
  async delete(id) {
    const entryId = normalizeId(id);
    const removed = await this.#repository.deleteById(entryId);

    if (removed === null || removed === undefined) {
      throw new NotFoundError(entryId);
    }

    return removed;
  }

  /**
   * Remove vários cálculos. Operação idempotente: ids inexistentes não falham.
   *
   * @param {unknown} ids
   * @returns {Promise<{ removed: Array<Readonly<{ id: string }>>, removedCount: number, missingIds: string[] }>}
   */
  async deleteMany(ids) {
    if (!Array.isArray(ids)) {
      throw new ValidationError('A lista de cálculos a apagar tem de ser um array.', 'ids');
    }

    const uniqueIds = [...new Set(ids.map((id) => normalizeId(id)))];
    const removed = [];
    const missingIds = [];

    for (const id of uniqueIds) {
      const entry = await this.#repository.deleteById(id);

      if (entry === null || entry === undefined) {
        missingIds.push(id);
      } else {
        removed.push(entry);
      }
    }

    return { removed: removed.sort(compareEntries), removedCount: removed.length, missingIds };
  }

  /**
   * Remove do histórico os cálculos anteriores a um instante.
   *
   * Entradas exatamente no instante de corte são preservadas.
   *
   * @param {unknown} cutoff Date ou string ISO-8601
   * @returns {Promise<{ cutoff: string, removed: Array<Readonly<{ id: string }>>, removedCount: number, remaining: number }>}
   */
  async deleteOlderThan(cutoff) {
    const cutoffIso = toIsoTimestamp(cutoff, 'cutoff');

    if (Number.isNaN(Date.parse(cutoffIso))) {
      throw new ValidationError('A data de corte é inválida.', 'cutoff');
    }

    const removed = await this.#repository.deleteOlderThan(cutoffIso);
    const remaining = (await this.#repository.list()).length;

    return {
      cutoff: cutoffIso,
      removed: removed.sort(compareEntries),
      removedCount: removed.length,
      remaining,
    };
  }

  /**
   * Apaga todo o histórico do utilizador.
   *
   * @returns {Promise<{ removedCount: number, removed: Array<Readonly<{ id: string }>> }>}
   */
  async clear() {
    const removed = await this.#repository.deleteAll();
    return { removedCount: removed.length, removed: removed.sort(compareEntries) };
  }
}
