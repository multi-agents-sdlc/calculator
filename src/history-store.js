/**
 * Histórico de cálculos restrito à sessão activa (apenas em memória).
 *
 * Cada entrada guarda a expressão tal como foi submetida e o texto do
 * resultado tal como foi devolvido ao utilizador, para que a consulta nunca
 * recalcule a expressão.
 */
export function createHistoryStore() {
  const entries = [];

  return {
    add({ expression, result }) {
      const entry = Object.freeze({
        index: entries.length + 1,
        expression,
        result,
      });
      entries.push(entry);
      return entry;
    },
    all() {
      return entries.slice();
    },
    last() {
      return entries.length > 0 ? entries[entries.length - 1] : null;
    },
    get size() {
      return entries.length;
    },
  };
}
