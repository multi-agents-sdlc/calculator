/**
 * Implementacao em memoria do repositorio de tarefas.
 * Util para testes de casos de uso e para execucao sem persistencia em disco.
 */
export class InMemoryTaskRepository {
  #tasks = new Map();

  async list() {
    return [...this.#tasks.values()].map((task) => ({ ...task }));
  }

  async findById(id) {
    const task = this.#tasks.get(String(id));
    return task ? { ...task } : null;
  }

  async insert(task) {
    if (this.#tasks.has(task.id)) {
      throw new Error(`Tarefa ${task.id} ja existe.`);
    }
    this.#tasks.set(task.id, { ...task });
    return { ...task };
  }

  async update(task) {
    if (!this.#tasks.has(task.id)) return null;
    this.#tasks.set(task.id, { ...task });
    return { ...task };
  }

  async delete(id) {
    return this.#tasks.delete(String(id));
  }
}
