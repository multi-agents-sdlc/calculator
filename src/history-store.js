/**
 * Armazenamento do histórico de cálculos.
 *
 * A store não conhece o DOM nem o localStorage: recebe um adaptador de
 * persistência (qualquer objecto com `getItem`/`setItem`, como o
 * `window.localStorage`) e degrada para memória quando não existe.
 */

export const DEFAULT_STORAGE_KEY = 'calculator.history';
export const DEFAULT_LIMIT = 100;

let idCounter = 0;

function defaultIdFactory() {
  idCounter += 1;
  return `${Date.now().toString(36)}-${idCounter.toString(36)}`;
}

function defaultNow() {
  return new Date().toISOString();
}

/**
 * Adaptador de persistência em memória, usado como fallback (modo privado,
 * SSR, testes) para que a aplicação nunca rebente por falta de storage.
 */
export function createMemoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
  };
}

function isValidEntry(entry) {
  return (
    entry !== null &&
    typeof entry === 'object' &&
    typeof entry.id === 'string' &&
    typeof entry.expression === 'string' &&
    typeof entry.result === 'number' &&
    Number.isFinite(entry.result) &&
    typeof entry.createdAt === 'string'
  );
}

export class HistoryStore {
  #storage;
  #storageKey;
  #limit;
  #now;
  #idFactory;
  #listeners = new Set();
  #entries;

  /**
   * @param {object} [options]
   * @param {{getItem: Function, setItem: Function}|null} [options.storage]
   * @param {string} [options.storageKey]
   * @param {number} [options.limit] número máximo de entradas guardadas
   * @param {() => string} [options.now] fonte de tempo (ISO string)
   * @param {() => string} [options.idFactory]
   */
  constructor({
    storage = null,
    storageKey = DEFAULT_STORAGE_KEY,
    limit = DEFAULT_LIMIT,
    now = defaultNow,
    idFactory = defaultIdFactory,
  } = {}) {
    if (!Number.isInteger(limit) || limit < 1) {
      throw new TypeError('limit must be a positive integer');
    }

    this.#storage = storage;
    this.#storageKey = storageKey;
    this.#limit = limit;
    this.#now = now;
    this.#idFactory = idFactory;
    this.#entries = this.#readPersisted();
  }

  get limit() {
    return this.#limit;
  }

  get size() {
    return this.#entries.length;
  }

  /**
   * Guarda um cálculo no histórico. A entrada mais recente fica em primeiro.
   *
   * @param {{expression: string, result: number}} calculation
   * @returns {{id: string, expression: string, result: number, createdAt: string}}
   */
  record({ expression, result }) {
    if (typeof expression !== 'string' || expression.trim() === '') {
      throw new TypeError('expression must be a non-empty string');
    }
    if (typeof result !== 'number' || !Number.isFinite(result)) {
      throw new TypeError('result must be a finite number');
    }

    /** @type {{id: string, expression: string, result: number, createdAt: string}} */
    const entry = Object.freeze({
      id: this.#idFactory(),
      expression: expression.trim(),
      result,
      createdAt: this.#now(),
    });

    this.#entries = [entry, ...this.#entries].slice(0, this.#limit);
    this.#persist();
    this.#notify();
    return entry;
  }

  /**
   * Devolve as entradas do histórico (mais recentes primeiro).
   *
   * @param {{limit?: number}} [options]
   */
  list({ limit } = {}) {
    const entries = this.#entries.slice();
    if (typeof limit !== 'number') {
      return entries;
    }
    if (!Number.isFinite(limit) || limit < 0) {
      throw new RangeError('limit must be a non-negative number');
    }
    return entries.slice(0, Math.floor(limit));
  }

  clear() {
    if (this.#entries.length === 0) {
      return;
    }
    this.#entries = [];
    this.#persist();
    this.#notify();
  }

  /**
   * @param {(entries: ReadonlyArray<object>) => void} listener
   * @returns {() => void} função para cancelar a subscrição
   */
  subscribe(listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('listener must be a function');
    }
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }

  #readPersisted() {
    if (!this.#storage) {
      return [];
    }
    try {
      const raw = this.#storage.getItem(this.#storageKey);
      if (typeof raw !== 'string' || raw === '') {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      // Dados persistidos são input externo: descarta entradas corrompidas
      // em vez de deixar a aplicação falhar.
      return parsed.filter(isValidEntry).slice(0, this.#limit);
    } catch {
      return [];
    }
  }

  #persist() {
    if (!this.#storage) {
      return;
    }
    try {
      this.#storage.setItem(this.#storageKey, JSON.stringify(this.#entries));
    } catch {
      // Storage cheio ou bloqueado: o histórico continua válido em memória.
    }
  }

  #notify() {
    const snapshot = this.list();
    for (const listener of this.#listeners) {
      listener(snapshot);
    }
  }
}
