/**
 * Porta/repositório do histórico de cálculos da sessão ativa.
 *
 * O histórico é deliberadamente **apenas em memória**: não escreve ficheiros,
 * não usa caches nem variáveis de ambiente. Cada instância do processo cria a
 * sua própria instância deste repositório, o que garante isolamento entre
 * sessões, entre execuções e entre terminais em simultâneo.
 */

/**
 * @typedef {object} HistoryEntry
 * @property {number} position Posição cronológica, a começar em 1.
 * @property {string} expression Expressão tal como foi submetida.
 * @property {string} result Resultado devolvido no momento do cálculo.
 */

/**
 * Cria um repositório de histórico em memória, vazio.
 *
 * @returns {{
 *   add(expression: string, result: string): HistoryEntry,
 *   list(): HistoryEntry[],
 *   size(): number,
 *   clear(): void
 * }}
 */
export function createInMemoryHistoryRepository() {
  /** @type {HistoryEntry[]} */
  const entries = [];

  return {
    add(expression, result) {
      if (typeof expression !== 'string' || expression.trim() === '') {
        throw new TypeError('a expressão registada tem de ser texto não vazio');
      }
      if (typeof result !== 'string') {
        throw new TypeError('o resultado registado tem de ser texto');
      }
      const entry = Object.freeze({ position: entries.length + 1, expression, result });
      entries.push(entry);
      return entry;
    },

    list() {
      return entries.slice();
    },

    size() {
      return entries.length;
    },

    clear() {
      entries.length = 0;
    }
  };
}
