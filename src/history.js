/**
 * Registo em memória dos cálculos concluídos com sucesso numa sessão ativa.
 *
 * Âmbito: apenas memória do processo. A coleção vive tanto quanto a sessão que a
 * possui e é descartada quando essa sessão termina (sem persistência em disco e
 * sem histórico entre sessões).
 */

/** Limite de registos apresentados por omissão no comando de consulta. */
export const DEFAULT_HISTORY_LIMIT = 10;

/**
 * @typedef {object} HistoryEntry
 * @property {number} position Posição sequencial (1-based) dentro da sessão.
 * @property {string} expression Expressão de entrada tal como foi executada.
 * @property {string} result Resultado já formatado, igual ao apresentado no terminal.
 */

export class History {
  /** @type {HistoryEntry[]} */
  #entries = [];

  /** @type {number} */
  #nextPosition = 1;

  /**
   * Acrescenta um registo e devolve-o.
   *
   * As posições crescem de forma monotónica e nunca são reutilizadas dentro da
   * mesma sessão, mesmo que a coleção seja consultada ou reduzida a um limite.
   *
   * @param {string} expression
   * @param {string} result
   * @returns {HistoryEntry}
   */
  append(expression, result) {
    if (typeof expression !== 'string') {
      throw new TypeError('A expressão registada tem de ser texto.');
    }
    if (typeof result !== 'string') {
      throw new TypeError('O resultado registado tem de ser texto.');
    }

    /** @type {HistoryEntry} */
    const entry = Object.freeze({
      position: this.#nextPosition,
      expression,
      result,
    });

    this.#nextPosition += 1;
    this.#entries.push(entry);

    return entry;
  }

  /** Número de registos existentes na sessão. */
  get size() {
    return this.#entries.length;
  }

  /** Cópia dos registos por ordem de inserção (ordem cronológica de execução). */
  entries() {
    return [...this.#entries];
  }

  /**
   * Registos mais recentes, até ao limite indicado, por ordem cronológica.
   *
   * @param {number} [limit]
   * @returns {HistoryEntry[]}
   */
  recent(limit = DEFAULT_HISTORY_LIMIT) {
    const safeLimit = Number.isInteger(limit) && limit > 0 ? limit : DEFAULT_HISTORY_LIMIT;
    return this.#entries.slice(-safeLimit);
  }

  /**
   * Procura um registo pela sua posição sequencial.
   *
   * @param {number} position
   * @returns {HistoryEntry | null}
   */
  findByPosition(position) {
    if (!Number.isInteger(position)) {
      return null;
    }
    return this.#entries.find((entry) => entry.position === position) ?? null;
  }
}
