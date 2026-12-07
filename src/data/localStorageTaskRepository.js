import { PRIORITY, STATUS, isValidIsoDate } from '../domain/task.js';

const DEFAULT_KEY = 'task-manager:tasks:v1';

/** Armazenamento em memória usado quando o localStorage está indisponível. */
export function createMemoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => {
      data.set(key, String(value));
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

/** Mapeia uma row persistida para o modelo de domínio (descarta lixo). */
export function toTask(row) {
  if (!row || typeof row !== 'object') return null;
  if (typeof row.id !== 'string' || !row.id) return null;
  if (typeof row.title !== 'string' || !row.title) return null;

  const priority = Object.values(PRIORITY).includes(row.priority) ? row.priority : PRIORITY.MEDIUM;
  const status = Object.values(STATUS).includes(row.status) ? row.status : STATUS.TODO;
  const dueDate = isValidIsoDate(row.dueDate) ? row.dueDate : null;
  const createdAt = typeof row.createdAt === 'string' ? row.createdAt : new Date(0).toISOString();

  return {
    id: row.id,
    title: row.title,
    description: typeof row.description === 'string' ? row.description : '',
    project: typeof row.project === 'string' ? row.project : '',
    priority,
    status,
    dueDate,
    createdAt,
    updatedAt: typeof row.updatedAt === 'string' ? row.updatedAt : createdAt,
  };
}

/**
 * Adapter de persistência sobre uma Web Storage API.
 * Mantém o formato serializado isolado do resto da aplicação.
 *
 * @param {{ getItem: Function, setItem: Function, removeItem: Function }} storage
 * @param {{ key?: string, onError?: (error: unknown) => void }} [options]
 */
export function createLocalStorageTaskRepository(storage, options = {}) {
  if (!storage) {
    throw new TypeError('storage é obrigatório para criar o repositório de tarefas.');
  }

  const key = options.key ?? DEFAULT_KEY;
  const onError = options.onError ?? (() => {});
  // Serializa escritas para não perder atualizações concorrentes.
  let queue = Promise.resolve();

  function readRows() {
    let raw;
    try {
      raw = storage.getItem(key);
    } catch (error) {
      onError(error);
      return [];
    }

    if (!raw) return [];

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      onError(error);
      // Preserva a evidência do payload corrompido em vez de o apagar.
      try {
        storage.setItem(`${key}:corrupt:${Date.now()}`, raw);
        storage.removeItem(key);
      } catch (backupError) {
        onError(backupError);
      }
      return [];
    }

    if (!Array.isArray(parsed)) {
      onError(new Error('Formato persistido inválido: esperava um array de tarefas.'));
      return [];
    }

    return parsed.map(toTask).filter(Boolean);
  }

  function writeRows(rows) {
    storage.setItem(key, JSON.stringify(rows));
  }

  async function readAll() {
    await queue;
    return readRows();
  }

  function mutate(operation) {
    const result = queue.then(() => {
      const rows = readRows();
      const nextRows = operation(rows);
      writeRows(nextRows);
      return nextRows;
    });

    // Mantém a fila viva mesmo quando a operação falha.
    queue = result.then(
      () => undefined,
      () => undefined,
    );

    return result;
  }

  async function create(task) {
    await mutate((rows) => [...rows, task]);
    return task;
  }

  async function update(task) {
    await mutate((rows) => rows.map((row) => (row.id === task.id ? task : row)));
    return task;
  }

  async function remove(id) {
    await mutate((rows) => rows.filter((row) => row.id !== id));
  }

  return Object.freeze({ readAll, create, update, remove });
}
