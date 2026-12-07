/**
 * Adapter de persistência baseado em arquivo JSON.
 *
 * Isola o formato de armazenamento do domínio: a aplicação só conhece o
 * contrato (`list`, `findById`, `insert`, `update`, `remove`). Pode ser
 * substituído por SQL/ORM sem alterar serviços ou handlers.
 */
import { mkdir, readFile, rename, writeFile, unlink } from "node:fs/promises";
import { dirname } from "node:path";

export class JsonTaskRepository {
  /** @param {string} filePath caminho do arquivo de dados */
  constructor(filePath) {
    if (!filePath) throw new TypeError("JsonTaskRepository requer um caminho de arquivo.");
    this.filePath = filePath;
    // Serializa escritas para que operações concorrentes não se sobreponham.
    this.writeQueue = Promise.resolve();
  }

  #enqueue(operation) {
    const run = this.writeQueue.then(operation, operation);
    this.writeQueue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  async #readAll() {
    let raw;
    try {
      raw = await readFile(this.filePath, "utf8");
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
    if (raw.trim() === "") return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && Array.isArray(parsed.tasks)) return parsed.tasks;
    throw new Error(`Formato inesperado em ${this.filePath}`);
  }

  async #writeAll(tasks) {
    await mkdir(dirname(this.filePath), { recursive: true });
    const temporaryPath = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify({ tasks }, null, 2)}\n`, "utf8");
    try {
      await rename(temporaryPath, this.filePath);
    } catch (error) {
      await unlink(temporaryPath).catch(() => {});
      throw error;
    }
  }

  /** @returns {Promise<object[]>} */
  async list() {
    return this.#enqueue(async () => [...(await this.#readAll())]);
  }

  /** @param {string} id */
  async findById(id) {
    const tasks = await this.list();
    return tasks.find((task) => task.id === id) ?? null;
  }

  /** @param {object} task */
  async insert(task) {
    return this.#enqueue(async () => {
      const tasks = await this.#readAll();
      tasks.push(task);
      await this.#writeAll(tasks);
      return task;
    });
  }

  /** @param {string} id @param {object} task */
  async update(id, task) {
    return this.#enqueue(async () => {
      const tasks = await this.#readAll();
      const index = tasks.findIndex((item) => item.id === id);
      if (index === -1) return null;
      tasks[index] = task;
      await this.#writeAll(tasks);
      return task;
    });
  }

  /** @param {string} id */
  async remove(id) {
    return this.#enqueue(async () => {
      const tasks = await this.#readAll();
      const index = tasks.findIndex((item) => item.id === id);
      if (index === -1) return false;
      tasks.splice(index, 1);
      await this.#writeAll(tasks);
      return true;
    });
  }
}
