/**
 * Histórico de cálculos: guarda cada cálculo efetuado e expõe a lista
 * ordenada do mais recente para o mais antigo.
 *
 * O armazenamento é injetado (port/adapter): em produção usa `localStorage`,
 * nos testes usa-se um fake em memória.
 */

export const HISTORY_STORAGE_KEY = 'calculator.history.v1';
export const HISTORY_MAX_ENTRIES = 50;

/** Erro de validação do registo de histórico. */
export class HistoryValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'HistoryValidationError';
  }
}

/** Erro ao ler/gravar no armazenamento. */
export class HistoryStorageError extends Error {
  constructor(message, { cause } = {}) {
    super(message);
    this.name = 'HistoryStorageError';
    this.cause = cause;
  }
}

/** Adapter de armazenamento em memória (usado como fallback e nos testes). */
export function createMemoryStorage(initialValues = {}) {
  const values = new Map(Object.entries(initialValues));

  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
    clear() {
      values.clear();
    },
  };
}

function isValidEntry(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    value.id !== '' &&
    typeof value.expression === 'string' &&
    value.expression.trim() !== '' &&
    typeof value.result === 'number' &&
    Number.isFinite(value.result) &&
    typeof value.createdAt === 'string' &&
    !Number.isNaN(Date.parse(value.createdAt))
  );
}

/**
 * Cria o serviço de histórico.
 *
 * @param {{getItem(key: string): string|null, setItem(key: string, value: string): void}} storage
 * @param {{key?: string, maxEntries?: number, now?: () => number, idFactory?: (timestamp: number, sequence: number) => string}} [options]
 */
export function createHistoryStore(storage, options = {}) {
  if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
    throw new HistoryStorageError('Armazenamento indisponível');
  }

  const key = options.key ?? HISTORY_STORAGE_KEY;
  const maxEntries = options.maxEntries ?? HISTORY_MAX_ENTRIES;
  const now = options.now ?? (() => Date.now());
  const idFactory = options.idFactory ?? ((timestamp, sequence) => `calc-${timestamp}-${sequence}`);

  function readRaw() {
    try {
      return storage.getItem(key);
    } catch (error) {
      throw new HistoryStorageError('Não foi possível ler o histórico', { cause: error });
    }
  }

  function readEntries() {
    const raw = readRaw();
    if (!raw) {
      return [];
    }

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Dados corrompidos não devem rebentar a interface: começa-se de novo.
      return [];
    }

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter(isValidEntry)
      .map((entry) => ({
        id: entry.id,
        expression: entry.expression.trim(),
        result: entry.result,
        createdAt: entry.createdAt,
      }))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  }

  function writeEntries(entries) {
    try {
      storage.setItem(key, JSON.stringify(entries));
    } catch (error) {
      throw new HistoryStorageError('Não foi possível guardar o histórico', { cause: error });
    }
  }

  return {
    /** Lista os cálculos, do mais recente para o mais antigo. */
    list() {
      return readEntries();
    },

    /**
     * Regista um cálculo concluído.
     * @param {{expression: string, result: number}} calculation
     * @returns {{id: string, expression: string, result: number, createdAt: string}}
     */
    add(calculation) {
      const expression =
        calculation && typeof calculation.expression === 'string' ? calculation.expression.trim() : '';

      if (expression === '') {
        throw new HistoryValidationError('Expressão inválida');
      }

      const result = calculation?.result;
      if (typeof result !== 'number' || !Number.isFinite(result)) {
        throw new HistoryValidationError('Resultado inválido');
      }

      const existing = readEntries();
      const timestamp = now();
      const entry = {
        id: idFactory(timestamp, existing.length + 1),
        expression,
        result,
        createdAt: new Date(timestamp).toISOString(),
      };

      writeEntries([entry, ...existing].slice(0, Math.max(1, maxEntries)));

      return entry;
    },

    /** Remove um cálculo pelo identificador. Devolve `true` se algo foi removido. */
    remove(id) {
      if (typeof id !== 'string' || id === '') {
        throw new HistoryValidationError('Identificador inválido');
      }

      const existing = readEntries();
      const remaining = existing.filter((entry) => entry.id !== id);
      if (remaining.length === existing.length) {
        return false;
      }

      writeEntries(remaining);
      return true;
    },

    /** Limpa todo o histórico. Devolve o número de registos removidos. */
    clear() {
      const removed = readEntries().length;
      writeEntries([]);
      return removed;
    },
  };
}

/**
 * Texto acessível de uma entrada de histórico.
 * @param {{expression: string, result: number}} entry
 * @param {(value: number) => string} formatResult
 */
export function describeEntry(entry, formatResult) {
  return `${entry.expression} = ${formatResult(entry.result)}`;
}
