/**
 * Histórico em memória dos cálculos efetuados numa sessão interativa.
 *
 * O registo é intencionalmente local à sessão: cada instância de
 * {@link SessionHistory} arranca vazia, pelo que cálculos de execuções
 * anteriores da calculadora nunca são reaproveitados.
 */

/** Número máximo de entradas apresentadas por `history` sem argumentos. */
export const DEFAULT_HISTORY_LIMIT = 20;

/** Mensagem apresentada quando a sessão ainda não tem cálculos. */
export const EMPTY_HISTORY_MESSAGE = 'Sem cálculos registados nesta sessão.';

/**
 * @typedef {object} HistoryEntry
 * @property {number} index Posição cronológica, numerada a partir de 1.
 * @property {string} expression Expressão tal como submetida pelo utilizador.
 * @property {string} result Texto do resultado devolvido no momento do cálculo.
 */

export class SessionHistory {
  /** @type {HistoryEntry[]} */
  #entries = [];

  /** Quantidade de cálculos registados. @returns {number} */
  get size() {
    return this.#entries.length;
  }

  /**
   * Regista um cálculo bem-sucedido na posição cronológica seguinte.
   *
   * O resultado é guardado como texto (o mesmo devolvido ao utilizador), de modo
   * a que consultas posteriores nunca recalculem a expressão.
   *
   * @param {string} expression Expressão tal como submetida.
   * @param {string} result Texto do resultado devolvido.
   * @returns {HistoryEntry} Entrada criada.
   */
  add(expression, result) {
    /** @type {HistoryEntry} */
    const entry = {
      index: this.#entries.length + 1,
      expression: String(expression),
      result: String(result),
    };
    this.#entries.push(entry);
    return entry;
  }

  /**
   * Todas as entradas, por ordem cronológica crescente.
   * @returns {HistoryEntry[]}
   */
  entries() {
    return [...this.#entries];
  }

  /**
   * Últimas `limit` entradas, preservando o índice original de cada uma.
   * @param {number} [limit]
   * @returns {HistoryEntry[]}
   */
  last(limit = DEFAULT_HISTORY_LIMIT) {
    if (!Number.isInteger(limit) || limit <= 0) {
      throw new RangeError('O limite do histórico deve ser um inteiro positivo.');
    }
    const start = Math.max(0, this.#entries.length - limit);
    return this.#entries.slice(start);
  }
}

/**
 * Produz as linhas a apresentar por um comando `history`.
 *
 * @param {SessionHistory} history Histórico da sessão ativa.
 * @param {number} [limit] Quantidade máxima de entradas a apresentar.
 * @returns {string[]} Linhas de saída, já formatadas.
 */
export function renderHistoryLines(history, limit = DEFAULT_HISTORY_LIMIT) {
  const entries = history.last(limit);
  if (entries.length === 0) {
    return [EMPTY_HISTORY_MESSAGE];
  }

  /** @type {string[]} */
  const lines = [];
  const omitted = history.size - entries.length;
  if (omitted > 0) {
    lines.push(
      `A mostrar as ${entries.length} entradas mais recentes de ${history.size} ` +
        `(${omitted} ${omitted === 1 ? 'entrada anterior não apresentada' : 'entradas anteriores não apresentadas'}).`,
    );
  }

  for (const entry of entries) {
    lines.push(`${entry.index}: ${entry.expression} = ${entry.result}`);
  }

  return lines;
}
