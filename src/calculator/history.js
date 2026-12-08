/**
 * Coleção em memória dos cálculos concluídos com sucesso na sessão ativa.
 *
 * Âmbito: exclusivamente a sessão. Não existe persistência em disco nem
 * histórico entre sessões (fora de âmbito desta tarefa).
 */

/** Número máximo de registos apresentados pelo comando de consulta. */
export const DEFAULT_HISTORY_LIMIT = 10;

function normalizeLimit(limit) {
  if (limit === undefined || limit === null) {
    return DEFAULT_HISTORY_LIMIT;
  }

  const value = Number(limit);
  if (!Number.isInteger(value) || value < 1) {
    return DEFAULT_HISTORY_LIMIT;
  }

  return value;
}

export class CalculationHistory {
  /** @type {ReadonlyArray<{position: number, expression: string, result: string}>} */
  #entries = [];

  /** Posição sequencial seguinte; nunca é reutilizada dentro da mesma sessão. */
  #nextPosition = 1;

  /** @returns {number} número de registos existentes */
  get size() {
    return this.#entries.length;
  }

  /**
   * Regista um cálculo concluído com sucesso.
   * @param {{expression: string, result: string}} calculation
   */
  append({ expression, result } = {}) {
    if (typeof expression !== 'string' || expression === '') {
      throw new TypeError('O registo exige uma expressão de entrada.');
    }

    if (typeof result !== 'string' || result === '') {
      throw new TypeError('O registo exige um resultado.');
    }

    const entry = Object.freeze({
      position: this.#nextPosition,
      expression,
      result,
    });

    this.#entries.push(entry);
    this.#nextPosition += 1;

    return entry;
  }

  /**
   * Registos em ordem cronológica (ordem de execução).
   * @returns {ReadonlyArray<{position: number, expression: string, result: string}>}
   */
  entries() {
    return Object.freeze(this.#entries.slice());
  }

  /**
   * Registos mais recentes até ao limite de apresentação.
   * @param {number} [limit]
   */
  list(limit) {
    const total = this.#entries.length;
    const size = normalizeLimit(limit);
    const start = Math.max(0, total - size);

    return Object.freeze({
      entries: Object.freeze(this.#entries.slice(start)),
      total,
      limit: size,
    });
  }

  /**
   * Devolve o registo na posição indicada, se existir.
   * @param {number} position
   */
  get(position) {
    if (!Number.isInteger(position) || position < 1) {
      return undefined;
    }

    return this.#entries.find((entry) => entry.position === position);
  }

  /** Descarta o histórico (usado quando a sessão termina). */
  clear() {
    this.#entries = [];
    this.#nextPosition = 1;
  }
}
