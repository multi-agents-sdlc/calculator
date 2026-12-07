import {
  NotFoundError,
  applyTaskUpdate,
  compareTasks,
  createTaskRecord,
  validateTaskInput,
} from './task.js';

/**
 * Porta de persistência esperada pelo serviço de aplicação.
 *
 * @typedef {Object} TaskRepository
 * @property {() => Promise<Array<object>>} readAll
 * @property {(task: object) => Promise<object>} create
 * @property {(task: object) => Promise<object>} update
 * @property {(id: string) => Promise<void>} remove
 */

function defaultIdFactory() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Casos de uso do gerenciador de tarefas.
 * Não conhece DOM nem localStorage — recebe a porta de persistência.
 *
 * @param {TaskRepository} repository
 * @param {{ now?: () => Date, idFactory?: () => string }} [options]
 */
export function createTaskService(repository, options = {}) {
  if (!repository) {
    throw new TypeError('repository é obrigatório para criar o serviço de tarefas.');
  }

  const now = options.now ?? (() => new Date());
  const idFactory = options.idFactory ?? defaultIdFactory;

  const timestamp = () => now().toISOString();

  async function listTasks() {
    const tasks = await repository.readAll();
    return [...tasks].sort(compareTasks);
  }

  async function getTask(id) {
    const tasks = await repository.readAll();
    const task = tasks.find((item) => item.id === id);
    if (!task) {
      throw new NotFoundError(id);
    }
    return task;
  }

  async function createTask(input) {
    const fields = validateTaskInput(input);
    const record = createTaskRecord(fields, { id: idFactory(), timestamp: timestamp() });
    await repository.create(record);
    return record;
  }

  async function updateTask(id, input) {
    const fields = validateTaskInput(input);
    const current = await getTask(id);
    const updated = applyTaskUpdate(current, fields, { timestamp: timestamp() });
    await repository.update(updated);
    return updated;
  }

  async function deleteTask(id) {
    await getTask(id);
    await repository.remove(id);
  }

  return Object.freeze({ listTasks, getTask, createTask, updateTask, deleteTask });
}
