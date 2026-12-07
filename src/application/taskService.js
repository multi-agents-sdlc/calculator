import { randomUUID } from 'node:crypto';

import { createTask, parseTaskInput } from '../domain/task.js';

/**
 * Erro de recurso inexistente. Mapeado para HTTP 404 na fronteira.
 */
export class NotFoundError extends Error {
  constructor(id) {
    super(`Tarefa ${id} nao encontrada.`);
    this.name = 'NotFoundError';
    this.id = id;
  }
}

/**
 * Casos de uso do gerenciador de tarefas. Nao conhece HTTP nem o mecanismo de
 * persistencia: depende apenas do repositorio injetado.
 */
export class TaskService {
  #repository;

  #now;

  #generateId;

  constructor({ repository, now = () => new Date().toISOString(), generateId = () => randomUUID() }) {
    if (!repository) throw new Error('TaskService requer um repository.');
    this.#repository = repository;
    this.#now = now;
    this.#generateId = generateId;
  }

  async list() {
    const tasks = await this.#repository.list();
    return [...tasks].sort((a, b) => {
      const byDate = String(b.createdAt).localeCompare(String(a.createdAt));
      return byDate !== 0 ? byDate : a.title.localeCompare(b.title, 'pt-BR');
    });
  }

  async get(id) {
    const task = await this.#repository.findById(String(id));
    if (!task) throw new NotFoundError(id);
    return task;
  }

  async create(input) {
    const data = parseTaskInput(input);
    const task = createTask({
      id: this.#generateId(),
      data,
      now: this.#now(),
    });
    return this.#repository.insert(task);
  }

  async update(id, input) {
    const existing = await this.get(id);
    const data = parseTaskInput(input, {
      defaults: {
        title: existing.title,
        description: existing.description,
        status: existing.status,
        priority: existing.priority,
        projectId: existing.projectId,
        dueDate: existing.dueDate,
      },
    });
    const updated = { ...existing, ...data, updatedAt: this.#now() };
    const saved = await this.#repository.update(updated);
    if (!saved) throw new NotFoundError(id);
    return saved;
  }

  async remove(id) {
    const existing = await this.get(id);
    const removed = await this.#repository.delete(existing.id);
    if (!removed) throw new NotFoundError(id);
    return existing;
  }
}
