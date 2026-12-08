/**
 * Histórico de cálculos com âmbito exclusivo da sessão ativa.
 *
 * Não há persistência: o histórico vive apenas na instância criada para a sessão
 * do terminal e é descartado quando a sessão termina.
 */

/**
 * Limite de apresentação da consulta de histórico.
 *
 * Assunção documentada (a validar com o dono do produto): na ausência de um valor
 * definido no produto, é usado este valor fixo. Não existe configuração nova — o
 * valor é uma constante do módulo e pode ser injetado apenas em testes.
 */
export const MAX_HISTORY_DISPLAY = 20;

/**
 * @typedef {object} HistoryEntry
 * @property {number} position posição sequencial na sessão (1-based)
 * @property {string} expression expressão de entrada tal como fornecida pelo utilizador
 * @property {string} result resultado já formatado para apresentação
 */

/**
 * @typedef {object} HistoryView
 * @property {HistoryEntry[]} entries registos por ordem cronológica (mais antigos primeiro)
 * @property {number} total número total de registos existentes na sessão
 * @property {number} omitted número de registos não apresentados por excederem o limite
 * @property {number} limit limite de apresentação aplicado
 */

/**
 * @typedef {object} EntryLookup
 * @property {boolean} ok
 * @property {HistoryEntry} [entry]
 * @property {'invalid-position' | 'missing-position'} [reason]
 * @property {number} [total]
 */

/** @param {number} limit */
function assertValidLimit(limit) {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError('O limite de apresentação do histórico deve ser um inteiro positivo.');
  }
}

export class CalculationHistory {
  /** @type {HistoryEntry[]} */
  #entries = [];

  /** @returns {number} número de registos existentes na sessão */
  get size() {
    return this.#entries.length;
  }

  /**
   * Regista um cálculo concluído com sucesso.
   * @param {string} expression
   * @param {string} result
   * @returns {HistoryEntry}
   */
  add(expression, result) {
    /** @type {HistoryEntry} */
    const entry = Object.freeze({
      position: this.#entries.length + 1,
      expression,
      result,
    });

    this.#entries.push(entry);
    return { ...entry };
  }

  /**
   * Devolve os registos mais recentes até ao limite, por ordem cronológica.
   * @param {number} [limit]
   * @returns {HistoryView}
   */
  recent(limit = MAX_HISTORY_DISPLAY) {
    assertValidLimit(limit);

    const total = this.#entries.length;
    const visible = total > limit ? this.#entries.slice(total - limit) : this.#entries.slice();

    return {
      entries: visible.map((entry) => ({ ...entry })),
      total,
      omitted: total - visible.length,
      limit,
    };
  }

  /**
   * Procura um registo pela posição indicada pelo utilizador.
   * Não altera o estado do histórico, mesmo quando a posição não existe.
   * @param {number} position
   * @returns {EntryLookup}
   */
  at(position) {
    if (!Number.isInteger(position) || position < 1) {
      return { ok: false, reason: 'invalid-position', total: this.size };
    }

    const entry = this.#entries[position - 1];
    if (!entry) {
      return { ok: false, reason: 'missing-position', total: this.size };
    }

    return { ok: true, entry: { ...entry } };
  }
}
