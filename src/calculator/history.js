/**
 * Registos do histórico de cálculos, com âmbito exclusivo da sessão ativa.
 *
 * Os registos vivem apenas em memória: quando a sessão termina, o histórico
 * desaparece e uma nova sessão começa sempre vazia.
 */

/**
 * @typedef {object} HistoryRecord
 * @property {number} position posição sequencial na sessão (começa em 1)
 * @property {string} expression expressão introduzida pelo utilizador
 * @property {number} result resultado numérico do cálculo
 */

export class SessionHistory {
  /** @type {HistoryRecord[]} */
  #records = [];

  /**
   * Número de registos existentes na sessão.
   * @returns {number}
   */
  get size() {
    return this.#records.length;
  }

  /**
   * Cópia dos registos por ordem cronológica.
   * @returns {HistoryRecord[]}
   */
  list() {
    return this.#records.map((record) => ({ ...record }));
  }

  /**
   * Registos mais recentes, por ordem cronológica.
   * @param {number} limit número máximo de registos a devolver
   * @returns {HistoryRecord[]}
   */
  recent(limit) {
    const bounded = Math.max(0, Math.trunc(limit));
    if (bounded === 0) {
      return [];
    }
    return this.#records.slice(-bounded).map((record) => ({ ...record }));
  }

  /**
   * Registo na posição indicada.
   * @param {number} position posição sequencial (1-based)
   * @returns {HistoryRecord | undefined}
   */
  find(position) {
    return this.#records.find((record) => record.position === position);
  }

  /**
   * Acrescenta um registo com a posição sequencial seguinte.
   * @param {{expression: string, result: number}} entry
   * @returns {HistoryRecord} registo criado
   */
  add({ expression, result }) {
    const record = {
      position: this.#records.length + 1,
      expression,
      result,
    };
    this.#records.push(record);
    return { ...record };
  }
}
