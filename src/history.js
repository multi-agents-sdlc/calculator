/**
 * Histórico de cálculos com âmbito exclusivo da sessão ativa.
 *
 * Não há persistência entre sessões: o histórico vive em memória, na instância
 * criada pela sessão do terminal. As consultas são apenas de leitura — nunca
 * consomem, removem ou reordenam registos.
 */

/**
 * Limite de apresentação da consulta de histórico.
 *
 * Assunção registada na task #79: na ausência de um valor acordado com o dono
 * do produto, usa-se este valor fixo documentado (ver docs/history.md) em vez
 * de introduzir configuração nova.
 */
export const HISTORY_DISPLAY_LIMIT = 10;

export const EMPTY_HISTORY_MESSAGE =
  'Sem cálculos registados nesta sessão. Execute um cálculo para começar o histórico.';

/**
 * @param {unknown} limit
 * @returns {number}
 */
export function assertDisplayLimit(limit) {
  if (!Number.isInteger(limit) || /** @type {number} */ (limit) < 1) {
    throw new RangeError('O limite de apresentação do histórico deve ser um inteiro positivo.');
  }
  return /** @type {number} */ (limit);
}

/**
 * @param {{position: number, expression: string, result: string}} entry
 * @returns {string}
 */
export function formatEntryLine(entry) {
  return `${entry.position}. ${entry.expression} = ${entry.result}`;
}

/**
 * @param {number} position
 * @param {number} total
 * @returns {string}
 */
export function unknownPositionMessage(position, total) {
  if (total === 0) {
    return `Erro: não existe registo na posição ${position}. ${EMPTY_HISTORY_MESSAGE}`;
  }
  const plural = total === 1 ? 'registo' : 'registos';
  return `Erro: não existe registo na posição ${position}. O histórico desta sessão tem ${total} ${plural}.`;
}

/**
 * @typedef {object} HistoryEntry
 * @property {number} position Posição sequencial (1-based) na sessão.
 * @property {string} expression Expressão tal como foi introduzida.
 * @property {string} result Resultado já formatado para apresentação.
 */

/**
 * @typedef {object} HistoryListing
 * @property {boolean} empty
 * @property {number} total Registos existentes na sessão.
 * @property {number} shown Registos efetivamente apresentados.
 * @property {boolean} truncated Verdadeiro quando existem registos omitidos.
 * @property {string[]} lines Linhas prontas a imprimir.
 */

export class CalculationHistory {
  /** @type {HistoryEntry[]} */
  #entries = [];

  /** @returns {number} */
  get size() {
    return this.#entries.length;
  }

  /** @returns {boolean} */
  get isEmpty() {
    return this.#entries.length === 0;
  }

  /**
   * Regista um cálculo concluído com sucesso.
   *
   * @param {string} expression
   * @param {string} result
   * @returns {HistoryEntry}
   */
  record(expression, result) {
    const entry = Object.freeze({
      position: this.#entries.length + 1,
      expression: String(expression),
      result: String(result),
    });
    this.#entries.push(entry);
    return entry;
  }

  /**
   * Cópia das entradas, por ordem cronológica.
   *
   * @returns {HistoryEntry[]}
   */
  entries() {
    return [...this.#entries];
  }

  /**
   * @param {number} position
   * @returns {HistoryEntry | undefined}
   */
  find(position) {
    if (!Number.isSafeInteger(position) || position < 1) {
      return undefined;
    }
    return this.#entries[position - 1];
  }

  /**
   * Apresenta os registos mais recentes até ao limite indicado e, quando há
   * registos omitidos, indica o total existente na sessão.
   *
   * @param {number} [limit]
   * @returns {HistoryListing}
   */
  formatList(limit = HISTORY_DISPLAY_LIMIT) {
    assertDisplayLimit(limit);

    const total = this.#entries.length;

    if (total === 0) {
      return {
        empty: true,
        total,
        shown: 0,
        truncated: false,
        lines: [EMPTY_HISTORY_MESSAGE],
      };
    }

    const shown = Math.min(total, limit);
    const lines = this.#entries.slice(total - shown).map(formatEntryLine);
    const truncated = total > limit;

    if (truncated) {
      lines.push(
        `Total de cálculos registados nesta sessão: ${total} (a mostrar os ${shown} mais recentes).`,
      );
    }

    return { empty: false, total, shown, truncated, lines };
  }

  /**
   * Apresenta um registo pela sua posição, sem alterar o estado do histórico.
   *
   * @param {number} position
   * @returns {{ok: true, lines: string[], entry: HistoryEntry} | {ok: false, lines: string[]}}
   */
  formatEntry(position) {
    const entry = this.find(position);

    if (!entry) {
      return { ok: false, lines: [unknownPositionMessage(position, this.#entries.length)] };
    }

    return { ok: true, lines: [formatEntryLine(entry)], entry };
  }
}
