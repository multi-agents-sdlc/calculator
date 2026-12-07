/**
 * Domínio de Tarefas.
 *
 * Este módulo é puro: não conhece HTTP, banco de dados nem o framework de UI.
 * Todas as invariantes da tarefa (campos obrigatórios, limites, enumerações)
 * são garantidas aqui, independentemente do transporte usado.
 */

export const TASK_STATUSES = Object.freeze(["todo", "in_progress", "done"]);
export const TASK_PRIORITIES = Object.freeze(["low", "medium", "high"]);

export const TASK_DEFAULTS = Object.freeze({
  description: "",
  status: "todo",
  priority: "medium",
  projectId: null,
  dueDate: null,
});

export const TASK_LIMITS = Object.freeze({
  title: 200,
  description: 2000,
  projectId: 120,
});

const TASK_FIELDS = Object.freeze([
  "title",
  "description",
  "status",
  "priority",
  "projectId",
  "dueDate",
]);

export class TaskValidationError extends Error {
  /**
   * @param {Array<{ field: string, message: string }>} details
   */
  constructor(details) {
    super("Dados da tarefa inválidos.");
    this.name = "TaskValidationError";
    this.code = "VALIDATION_ERROR";
    this.details = details;
  }
}

export class TaskNotFoundError extends Error {
  /** @param {string} id */
  constructor(id) {
    super("Tarefa não encontrada.");
    this.name = "TaskNotFoundError";
    this.code = "TASK_NOT_FOUND";
    this.taskId = id;
  }
}

const hasValue = (source, key) =>
  Object.prototype.hasOwnProperty.call(source, key) && source[key] !== undefined;

const asEnum = (value) =>
  typeof value === "string" ? value.trim().toLowerCase() : null;

/**
 * Valida uma data no formato `YYYY-MM-DD`, rejeitando datas inexistentes
 * (ex.: 2024-02-31) que o `Date` normalizaria silenciosamente.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isIsoCalendarDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/**
 * Sanitiza e valida o input externo de uma tarefa.
 *
 * @param {unknown} input corpo recebido pela API
 * @param {{ partial?: boolean }} [options] `partial: true` aceita alterações parciais
 * @returns {Record<string, unknown>} apenas os campos presentes (ou completos, quando `partial: false`)
 * @throws {TaskValidationError}
 */
export function sanitizeTaskInput(input, { partial = false } = {}) {
  const source = input === undefined || input === null ? {} : input;

  if (typeof source !== "object" || Array.isArray(source)) {
    throw new TaskValidationError([
      { field: "body", message: "O corpo do pedido deve ser um objeto JSON." },
    ]);
  }

  /** @type {Array<{ field: string, message: string }>} */
  const details = [];
  /** @type {Record<string, unknown>} */
  const values = {};

  if (hasValue(source, "title")) {
    if (typeof source.title !== "string") {
      details.push({ field: "title", message: "O título deve ser um texto." });
    } else {
      const title = source.title.trim();
      if (title.length === 0) {
        details.push({ field: "title", message: "O título é obrigatório." });
      } else if (title.length > TASK_LIMITS.title) {
        details.push({
          field: "title",
          message: `O título deve ter no máximo ${TASK_LIMITS.title} caracteres.`,
        });
      } else {
        values.title = title;
      }
    }
  } else if (!partial) {
    details.push({ field: "title", message: "O título é obrigatório." });
  }

  if (hasValue(source, "description")) {
    const description = source.description;
    if (description === null) {
      values.description = "";
    } else if (typeof description !== "string") {
      details.push({ field: "description", message: "A descrição deve ser um texto." });
    } else if (description.trim().length > TASK_LIMITS.description) {
      details.push({
        field: "description",
        message: `A descrição deve ter no máximo ${TASK_LIMITS.description} caracteres.`,
      });
    } else {
      values.description = description.trim();
    }
  } else if (!partial) {
    values.description = TASK_DEFAULTS.description;
  }

  if (hasValue(source, "status")) {
    const status = asEnum(source.status);
    if (!status || !TASK_STATUSES.includes(status)) {
      details.push({
        field: "status",
        message: `O status deve ser um de: ${TASK_STATUSES.join(", ")}.`,
      });
    } else {
      values.status = status;
    }
  } else if (!partial) {
    values.status = TASK_DEFAULTS.status;
  }

  if (hasValue(source, "priority")) {
    const priority = asEnum(source.priority);
    if (!priority || !TASK_PRIORITIES.includes(priority)) {
      details.push({
        field: "priority",
        message: `A prioridade deve ser uma de: ${TASK_PRIORITIES.join(", ")}.`,
      });
    } else {
      values.priority = priority;
    }
  } else if (!partial) {
    values.priority = TASK_DEFAULTS.priority;
  }

  if (hasValue(source, "projectId")) {
    const projectId = source.projectId;
    if (projectId === null || (typeof projectId === "string" && projectId.trim() === "")) {
      values.projectId = null;
    } else if (typeof projectId !== "string") {
      details.push({ field: "projectId", message: "O projeto deve ser um texto." });
    } else if (projectId.trim().length > TASK_LIMITS.projectId) {
      details.push({
        field: "projectId",
        message: `O projeto deve ter no máximo ${TASK_LIMITS.projectId} caracteres.`,
      });
    } else {
      values.projectId = projectId.trim();
    }
  } else if (!partial) {
    values.projectId = TASK_DEFAULTS.projectId;
  }

  if (hasValue(source, "dueDate")) {
    const dueDate = source.dueDate;
    if (dueDate === null || (typeof dueDate === "string" && dueDate.trim() === "")) {
      values.dueDate = null;
    } else if (!isIsoCalendarDate(dueDate)) {
      details.push({
        field: "dueDate",
        message: "O prazo deve ser uma data válida no formato AAAA-MM-DD.",
      });
    } else {
      values.dueDate = dueDate;
    }
  } else if (!partial) {
    values.dueDate = TASK_DEFAULTS.dueDate;
  }

  if (details.length > 0) throw new TaskValidationError(details);
  return values;
}

/**
 * @param {() => Date | string} now
 * @returns {string} timestamp ISO-8601
 */
function timestamp(now) {
  const value = typeof now === "function" ? now() : now;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new TypeError("now() deve devolver uma data válida.");
  return date.toISOString();
}

/**
 * Cria uma tarefa nova (sem persistir — isso é responsabilidade do repositório).
 *
 * @param {unknown} input
 * @param {{ now?: () => Date, generateId?: () => string }} [deps]
 * @returns {object}
 * @throws {TaskValidationError}
 */
export function createTask(input, deps = {}) {
  const now = deps.now ?? (() => new Date());
  const generateId = deps.generateId ?? (() => globalThis.crypto.randomUUID());
  const values = sanitizeTaskInput(input, { partial: false });
  const createdAt = timestamp(now);

  return {
    id: generateId(),
    title: values.title,
    description: values.description,
    status: values.status,
    priority: values.priority,
    projectId: values.projectId,
    dueDate: values.dueDate,
    createdAt,
    updatedAt: createdAt,
  };
}

/**
 * Aplica alterações a uma tarefa existente, devolvendo uma nova instância.
 *
 * @param {object} current tarefa já persistida
 * @param {unknown} input
 * @param {{ partial?: boolean, now?: () => Date }} [deps] `partial: false` substitui o recurso (PUT)
 * @returns {object}
 * @throws {TaskValidationError}
 */
export function updateTask(current, input, deps = {}) {
  const partial = deps.partial ?? true;
  const now = deps.now ?? (() => new Date());
  const values = sanitizeTaskInput(input, { partial });

  /** @type {Record<string, unknown>} */
  const next = { ...current };
  for (const field of TASK_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(values, field)) next[field] = values[field];
  }
  next.updatedAt = timestamp(now);
  return next;
}
