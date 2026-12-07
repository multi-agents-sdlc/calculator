/**
 * Casos de uso de tarefas.
 *
 * Orquestra repositório + domínio sem conhecer HTTP. O handler HTTP apenas
 * converte request/response; toda regra vive aqui e no domínio.
 */
import { createTask, updateTask, TaskNotFoundError } from "../domain/task.js";

export class TaskService {
  /**
   * @param {{ repository: object, now?: () => Date, generateId?: () => string }} deps
   */
  constructor({ repository, now, generateId } = {}) {
    if (!repository) throw new TypeError("TaskService requer um repository.");
    this.repository = repository;
    this.now = now;
    this.generateId = generateId;
  }

  /**
   * @param {{ projectId?: string | null, status?: string | null }} [filters]
   * @returns {Promise<object[]>} tarefas mais recentes primeiro
   */
  async listTasks(filters = {}) {
    const projectId = normalizeFilter(filters.projectId);
    const status = normalizeFilter(filters.status);
    const tasks = await this.repository.list();

    return tasks
      .filter((task) => (status ? task.status === status : true))
      .filter((task) =>
        projectId ? String(task.projectId ?? "").toLowerCase() === projectId : true,
      )
      .sort((a, b) => {
        const byCreatedAt = String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
        return byCreatedAt !== 0 ? byCreatedAt : String(a.id).localeCompare(String(b.id));
      });
  }

  /** @param {string} id */
  async getTask(id) {
    const task = await this.repository.findById(id);
    if (!task) throw new TaskNotFoundError(id);
    return task;
  }

  /** @param {unknown} input */
  async createTask(input) {
    const task = createTask(input, { now: this.now, generateId: this.generateId });
    await this.repository.insert(task);
    return task;
  }

  /** Substituição completa (PUT). @param {string} id @param {unknown} input */
  async replaceTask(id, input) {
    return this.#applyUpdate(id, input, { partial: false });
  }

  /** Alteração parcial (PATCH). @param {string} id @param {unknown} input */
  async updateTask(id, input) {
    return this.#applyUpdate(id, input, { partial: true });
  }

  async #applyUpdate(id, input, { partial }) {
    const current = await this.getTask(id);
    const next = updateTask(current, input, { partial, now: this.now });
    const saved = await this.repository.update(id, next);
    if (!saved) throw new TaskNotFoundError(id);
    return saved;
  }

  /** @param {string} id */
  async deleteTask(id) {
    const removed = await this.repository.remove(id);
    if (!removed) throw new TaskNotFoundError(id);
    return true;
  }
}

function normalizeFilter(value) {
  if (typeof value !== "string") return "";
  return value.trim().toLowerCase();
}
