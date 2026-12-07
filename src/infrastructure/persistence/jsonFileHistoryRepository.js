import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { compareCalculationsDesc } from '../../application/historyRepository.js';

/**
 * Adapter de persistência em ficheiro JSON.
 *
 * O ficheiro guarda o histórico de todos os utilizadores locais; cada cálculo
 * inclui o `userId` como chave de propriedade. As escritas são serializadas
 * (fila interna) e atómicas (ficheiro temporário + rename), garantindo que
 * cálculos concorrentes não se perdem.
 */
export class JsonFileHistoryRepository {
  /** @type {string} */
  #filePath;

  /** @type {Promise<void>} */
  #mutationChain = Promise.resolve();

  /** @param {{ filePath: string }} options */
  constructor({ filePath }) {
    if (typeof filePath !== 'string' || filePath.length === 0) {
      throw new TypeError('JsonFileHistoryRepository requer um filePath.');
    }

    this.#filePath = filePath;
  }

  /**
   * @param {import('../../application/historyRepository.js').CalculationRecord} calculation
   * @returns {Promise<import('../../application/historyRepository.js').CalculationRecord>}
   */
  async save(calculation) {
    return this.#mutate((records) => {
      records.push(calculation);
      return calculation;
    });
  }

  /**
   * @param {string} userId
   * @param {{ limit: number, offset: number }} options
   * @returns {Promise<import('../../application/historyRepository.js').HistoryPage>}
   */
  async listByUser(userId, { limit, offset }) {
    const records = await this.#read();
    const owned = records.filter((record) => record.userId === userId).sort(compareCalculationsDesc);

    return {
      items: owned.slice(offset, offset + limit),
      total: owned.length,
    };
  }

  /**
   * @template T
   * @param {(records: import('../../application/historyRepository.js').CalculationRecord[]) => T} mutate
   * @returns {Promise<T>}
   */
  #mutate(mutate) {
    const operation = this.#mutationChain.then(async () => {
      const records = await this.#read();
      const result = mutate(records);
      await this.#write(records);
      return result;
    });

    this.#mutationChain = operation.then(
      () => undefined,
      () => undefined,
    );

    return operation;
  }

  /** @returns {Promise<import('../../application/historyRepository.js').CalculationRecord[]>} */
  async #read() {
    try {
      const contents = await readFile(this.#filePath, 'utf8');

      if (contents.trim().length === 0) {
        return [];
      }

      const parsed = JSON.parse(contents);

      if (!Array.isArray(parsed)) {
        throw new Error('Armazenamento de histórico inválido: era esperado um array.');
      }

      return parsed;
    } catch (error) {
      if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') {
        return [];
      }

      throw error;
    }
  }

  /** @param {ReadonlyArray<import('../../application/historyRepository.js').CalculationRecord>} records */
  async #write(records) {
    await mkdir(dirname(this.#filePath), { recursive: true });

    const temporaryPath = `${this.#filePath}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(records, null, 2)}\n`, 'utf8');
    await rename(temporaryPath, this.#filePath);
  }
}
