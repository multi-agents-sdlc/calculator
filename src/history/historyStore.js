/**
 * Histórico de cálculos: regras do domínio + persistência via port injetado.
 *
 * O store não conhece localStorage nem o DOM; recebe um port com read()/write()
 * para manter a fronteira de persistência substituível (e testável sem infraestrutura).
 */

export const DEFAULT_HISTORY_LIMIT = 50;
export const MAX_EXPRESSION_LENGTH = 200;
export const MAX_RESULT_LENGTH = 40;

export class HistoryValidationError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'HistoryValidationError';
    this.code = code;
  }
}

function generateId() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }
  return `calc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Converte um valor de data em ISO 8601, ou null quando inválido. */
export function toIsoString(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
}

/**
 * Descarta registos corrompidos/ambíguos vindos da persistência (dados não confiáveis).
 * @param {unknown} raw
 * @param {number} limit
 */
export function normalizeEntries(raw, limit = DEFAULT_HISTORY_LIMIT) {
  if (!Array.isArray(raw)) {
    return [];
  }

  const seen = new Set();
  const entries = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') {
      continue;
    }

    const id = typeof item.id === 'string' ? item.id.trim() : '';
    const expression = typeof item.expression === 'string' ? item.expression.trim() : '';
    const result = typeof item.result === 'string' ? item.result.trim() : '';
    const createdAt = toIsoString(item.createdAt);

    if (!id || !expression || !result || !createdAt || seen.has(id)) {
      continue;
    }

    seen.add(id);
    entries.push({
      id,
      expression: expression.slice(0, MAX_EXPRESSION_LENGTH),
      result: result.slice(0, MAX_RESULT_LENGTH),
      createdAt,
    });

    if (entries.length >= limit) {
      break;
    }
  }

  return entries.sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt));
}

function normalizeExpression(value) {
  if (typeof value !== 'string') {
    throw new HistoryValidationError('EXPRESSION_INVALID', 'A expressão é obrigatória.');
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    throw new HistoryValidationError('EXPRESSION_EMPTY', 'A expressão é obrigatória.');
  }
  if (trimmed.length > MAX_EXPRESSION_LENGTH) {
    throw new HistoryValidationError(
      'EXPRESSION_TOO_LONG',
      `A expressão não pode exceder ${MAX_EXPRESSION_LENGTH} caracteres.`,
    );
  }
  return trimmed;
}

function normalizeResult(value) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new HistoryValidationError('RESULT_INVALID', 'O resultado deve ser um número finito.');
    }
    return String(value);
  }
  if (typeof value !== 'string') {
    throw new HistoryValidationError('RESULT_INVALID', 'O resultado é obrigatório.');
  }
  const trimmed = value.trim();
  if (trimmed === '') {
    throw new HistoryValidationError('RESULT_INVALID', 'O resultado é obrigatório.');
  }
  if (trimmed.length > MAX_RESULT_LENGTH) {
    throw new HistoryValidationError(
      'RESULT_TOO_LONG',
      `O resultado não pode exceder ${MAX_RESULT_LENGTH} caracteres.`,
    );
  }
  return trimmed;
}

function persistenceFailure(message, cause) {
  return {
    code: 'PERSISTENCE_UNAVAILABLE',
    message,
    cause: cause instanceof Error ? cause.message : String(cause ?? ''),
  };
}

/**
 * @param {{
 *   port: { read(): unknown, write(entries: Array<object>): void },
 *   limit?: number,
 *   now?: () => Date,
 *   createId?: () => string,
 * }} options
 */
export function createHistoryStore(options = {}) {
  const {
    port,
    limit = DEFAULT_HISTORY_LIMIT,
    now = () => new Date(),
    createId = generateId,
  } = options;

  if (!port || typeof port.read !== 'function' || typeof port.write !== 'function') {
    throw new TypeError('createHistoryStore requer um port com read() e write().');
  }
  if (!Number.isInteger(limit) || limit < 1) {
    throw new TypeError('O limite do histórico deve ser um inteiro positivo.');
  }

  const listeners = new Set();
  let entries = [];
  let error = null;
  let hydrated = false;

  function snapshot() {
    return {
      entries: entries.map((entry) => ({ ...entry })),
      error: error ? { ...error } : null,
      limit,
    };
  }

  function notify() {
    const current = snapshot();
    for (const listener of listeners) {
      try {
        listener(current);
      } catch (listenerError) {
        // Um listener defeituoso não deve impedir a atualização dos restantes.
        if (typeof console !== 'undefined') {
          console.error('historyStore: listener falhou', listenerError);
        }
      }
    }
  }

  function hydrate() {
    if (hydrated) {
      return;
    }
    hydrated = true;
    try {
      entries = normalizeEntries(port.read(), limit);
      error = null;
    } catch (readError) {
      entries = [];
      error = persistenceFailure('Não foi possível ler o histórico guardado.', readError);
    }
  }

  function persist() {
    try {
      port.write(entries);
      error = null;
    } catch (writeError) {
      error = persistenceFailure(
        'As alterações ao histórico não ficaram guardadas neste dispositivo.',
        writeError,
      );
    }
  }

  return {
    /** @returns {Array<{id: string, expression: string, result: string, createdAt: string}>} */
    list() {
      hydrate();
      return entries.map((entry) => ({ ...entry }));
    },

    getSnapshot() {
      hydrate();
      return snapshot();
    },

    /**
     * Guarda um cálculo. Valida a entrada, aplica o limite e persiste.
     * @param {{ expression: string, result: string | number }} input
     */
    record(input) {
      const expression = normalizeExpression(input?.expression);
      const result = normalizeResult(input?.result);
      const createdAt = toIsoString(now()) ?? new Date().toISOString();
      const entry = { id: String(createId()), expression, result, createdAt };

      hydrate();
      entries = [entry, ...entries].slice(0, limit);
      persist();
      notify();
      return { ...entry };
    },

    clear() {
      hydrate();
      if (entries.length === 0) {
        return;
      }
      entries = [];
      persist();
      notify();
    },

    subscribe(listener) {
      if (typeof listener !== 'function') {
        throw new TypeError('subscribe requer uma função.');
      }
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
