/**
 * Adapters de persistência do histórico (porta definida em historyStore).
 *
 * Nenhum tipo de infraestrutura vaza para o domínio: aqui tratamos de JSON,
 * de falhas de quota/disponibilidade e de dados corrompidos.
 */

export const HISTORY_STORAGE_KEY = 'calculator.history.v1';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

/**
 * Port em memória: usado em contextos sem localStorage e nos testes.
 * @param {unknown[]} initialEntries
 */
export function createMemoryHistoryPort(initialEntries = []) {
  let state = Array.isArray(initialEntries) ? clone(initialEntries) : [];
  return {
    read() {
      return clone(state);
    },
    write(entries) {
      state = clone(Array.isArray(entries) ? entries : []);
    },
  };
}

function cloneSafeStorage() {
  if (typeof localStorage === 'undefined') {
    return null;
  }
  // Acesso pode falhar (modo privado, cookies bloqueados, iframe sandbox).
  return localStorage;
}

/**
 * Port sobre uma Storage API compatível (localStorage por omissão).
 * read() nunca lança por conteúdo corrompido: devolve lista vazia.
 * @param {{ storage?: Storage | null, key?: string }} [options]
 */
export function createHistoryPort(options = {}) {
  const { storage = cloneSafeStorage(), key = HISTORY_STORAGE_KEY } = options;

  if (!storage) {
    return createMemoryHistoryPort();
  }

  return {
    read() {
      let raw;
      try {
        raw = storage.getItem(key);
      } catch {
        return [];
      }
      if (raw == null || raw === '') {
        return [];
      }
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    },
    write(entries) {
      // Falhas de escrita (quota, storage indisponível) propagam para que o
      // store possa avisar o utilizador sem perder o estado em memória.
      storage.setItem(key, JSON.stringify(Array.isArray(entries) ? entries : []));
    },
  };
}
