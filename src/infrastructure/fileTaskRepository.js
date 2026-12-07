import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const EMPTY_STATE = { version: 1, tasks: [] };

/**
 * Adapter de persistencia em arquivo JSON.
 *
 * - Le o arquivo a cada operacao, para que varias instancias no mesmo processo
 *   vejam o mesmo estado.
 * - Serializa escritas numa fila interna (mutex) para evitar lost updates.
 * - Escreve em arquivo temporario e faz rename atomico.
 *
 * O acesso externo e isolado nesta camada: o dominio so ve o repositorio.
 */
export class FileTaskRepository {
  #filePath;

  #queue = Promise.resolve();

  constructor({ filePath }) {
    if (typeof filePath !== 'string' || filePath.trim().length === 0) {
      throw new Error('FileTaskRepository requer filePath.');
    }
    this.#filePath = filePath;
  }

  async list() {
    const state = await this.#read();
    return state.tasks.map((task) => ({ ...task }));
  }

  async findById(id) {
    const state = await this.#read();
    const task = state.tasks.find((item) => item.id === String(id));
    return task ? { ...task } : null;
  }

  async insert(task) {
    return this.#mutate((tasks) => {
      if (tasks.some((item) => item.id === task.id)) {
        throw new Error(`Tarefa ${task.id} ja existe.`);
      }
      tasks.push({ ...task });
      return { ...task };
    });
  }

  async update(task) {
    return this.#mutate((tasks) => {
      const index = tasks.findIndex((item) => item.id === task.id);
      if (index === -1) return null;
      tasks[index] = { ...task };
      return { ...task };
    });
  }

  async delete(id) {
    return this.#mutate((tasks) => {
      const index = tasks.findIndex((item) => item.id === String(id));
      if (index === -1) return false;
      tasks.splice(index, 1);
      return true;
    });
  }

  async #read() {
    let raw;
    try {
      raw = await readFile(this.#filePath, 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') return structuredClone(EMPTY_STATE);
      throw error;
    }

    if (raw.trim().length === 0) return structuredClone(EMPTY_STATE);

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error(`Arquivo de tarefas invalido: ${this.#filePath}`);
    }

    if (!parsed || !Array.isArray(parsed.tasks)) {
      throw new Error(`Arquivo de tarefas invalido: ${this.#filePath}`);
    }
    return { version: parsed.version ?? 1, tasks: parsed.tasks };
  }

  async #write(state) {
    await mkdir(dirname(this.#filePath), { recursive: true });
    const temporaryPath = `${this.#filePath}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
    await rename(temporaryPath, this.#filePath);
  }

  #mutate(operation) {
    const run = this.#queue.then(async () => {
      const state = await this.#read();
      const result = operation(state.tasks);
      await this.#write(state);
      return result;
    });
    this.#queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }
}
