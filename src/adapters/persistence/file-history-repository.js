import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createCalculation } from '../../domain/calculation.js';
import { HistoryStorageError, ValidationError } from '../../domain/errors.js';

const FILE_VERSION = 1;
export const DEFAULT_MAX_ENTRIES = 200;

/**
 * @typedef {import('../../domain/calculation.js').Calculation} Calculation
 */

/**
 * Persistência do histórico num ficheiro JSON local.
 *
 * Garantias:
 * - escrita atómica (ficheiro temporário + `rename`), pelo que um crash a meio
 *   nunca deixa o histórico truncado;
 * - operações serializadas numa fila, para que escritas concorrentes não
 *   percam registos (read-modify-write não é intercalado);
 * - leituras e escritas passam pela mesma fila, logo uma listagem nunca vê um
 *   estado parcial;
 * - número máximo de registos configurável (`maxEntries`), descartando os mais
 *   antigos — o histórico é limitado por desenho.
 *
 * Formato em disco:
 * ```json
 * { "version": 1, "entries": [ { "id": "...", "expression": "1+1", "result": 2, "createdAt": "..." } ] }
 * ```
 * `entries` está ordenado do mais recente para o mais antigo.
 *
 * @param {{ filePath: string, maxEntries?: number }} options
 */
export function createFileHistoryRepository({ filePath, maxEntries = DEFAULT_MAX_ENTRIES } = /** @type {any} */ ({})) {
  if (typeof filePath !== 'string' || filePath.trim() === '') {
    throw new Error('filePath é obrigatório para o repositório de histórico em ficheiro.');
  }

  if (!Number.isInteger(maxEntries) || maxEntries < 1) {
    throw new ValidationError('maxEntries deve ser um inteiro maior ou igual a 1.');
  }

  let queue = Promise.resolve();
  let temporaryFileCounter = 0;

  /**
   * Serializa as operações sobre o ficheiro.
   * @template T
   * @param {() => Promise<T>} operation
   * @returns {Promise<T>}
   */
  function enqueue(operation) {
    const result = queue.then(operation, operation);
    queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }

  /**
   * Lê e valida o estado persistido.
   * @returns {Promise<Calculation[]>}
   */
  async function readEntries() {
    let raw;

    try {
      raw = await readFile(filePath, 'utf8');
    } catch (error) {
      if (/** @type {any} */ (error)?.code === 'ENOENT') {
        return [];
      }

      throw new HistoryStorageError('Não foi possível ler o histórico de cálculos.');
    }

    if (raw.trim() === '') {
      return [];
    }

    let payload;
    try {
      payload = JSON.parse(raw);
    } catch {
      throw new HistoryStorageError('O ficheiro do histórico está corrompido.');
    }

    if (
      payload === null
      || typeof payload !== 'object'
      || payload.version !== FILE_VERSION
      || !Array.isArray(payload.entries)
    ) {
      throw new HistoryStorageError('O formato do ficheiro do histórico é inválido.');
    }

    return payload.entries.map(toDomain);
  }

  /**
   * @param {unknown} entry
   * @returns {Calculation}
   */
  function toDomain(entry) {
    try {
      return createCalculation(/** @type {any} */ (entry));
    } catch {
      throw new HistoryStorageError('O ficheiro do histórico contém registos inválidos.');
    }
  }

  /**
   * @param {Calculation[]} entries
   */
  async function persist(entries) {
    temporaryFileCounter += 1;
    const temporaryPath = `${filePath}.${process.pid}.${temporaryFileCounter}.tmp`;
    const payload = JSON.stringify({ version: FILE_VERSION, entries }, null, 2);

    try {
      await mkdir(dirname(filePath), { recursive: true });
      await writeFile(temporaryPath, `${payload}\n`, 'utf8');
      await rename(temporaryPath, filePath);
    } catch (error) {
      throw new HistoryStorageError('Não foi possível gravar o histórico de cálculos.');
    }
  }

  /**
   * @param {Calculation} calculation
   * @returns {Promise<Calculation>}
   */
  function append(calculation) {
    const entry = createCalculation(calculation);

    return enqueue(async () => {
      const entries = await readEntries();
      const withoutDuplicates = entries.filter((existing) => existing.id !== entry.id);
      await persist([entry, ...withoutDuplicates].slice(0, maxEntries));
      return entry;
    });
  }

  /**
   * @param {{ limit: number, offset: number }} options
   * @returns {Promise<{ items: Calculation[], total: number }>}
   */
  function list({ limit, offset } = { limit: 20, offset: 0 }) {
    return enqueue(async () => {
      const entries = await readEntries();
      return {
        items: entries.slice(offset, offset + limit),
        total: entries.length,
      };
    });
  }

  /**
   * @param {string} id
   * @returns {Promise<Calculation | null>}
   */
  function findById(id) {
    return enqueue(async () => {
      const entries = await readEntries();
      return entries.find((entry) => entry.id === id) ?? null;
    });
  }

  /**
   * @returns {Promise<number>} número de registos removidos
   */
  function clear() {
    return enqueue(async () => {
      const entries = await readEntries();

      if (entries.length > 0) {
        await persist([]);
      }

      return entries.length;
    });
  }

  return { append, list, findById, clear };
}
