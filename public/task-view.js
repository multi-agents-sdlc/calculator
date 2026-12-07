/**
 * Helpers puros da página de gerenciamento de tarefas.
 *
 * Este módulo não toca no DOM, o que permite testá-lo em Node e mantém a
 * lógica de formatação/filtro/validação fora dos componentes visuais.
 * A validação aqui é apenas para feedback rápido: o servidor revalida tudo.
 */

export const TASK_STATUSES = Object.freeze(["todo", "in_progress", "done"]);
export const TASK_PRIORITIES = Object.freeze(["low", "medium", "high"]);

export const STATUS_LABELS = Object.freeze({
  todo: "A fazer",
  in_progress: "Em andamento",
  done: "Concluída",
});

export const PRIORITY_LABELS = Object.freeze({
  low: "Baixa",
  medium: "Média",
  high: "Alta",
});

export const TITLE_MAX_LENGTH = 200;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const PROJECT_MAX_LENGTH = 120;

const TEXT_FALLBACK = "—";

/** @returns {{ title: string, description: string, status: string, priority: string, projectId: string, dueDate: string }} */
export function emptyFormValues() {
  return {
    title: "",
    description: "",
    status: "todo",
    priority: "medium",
    projectId: "",
    dueDate: "",
  };
}

/** Converte uma tarefa da API nos valores do formulário. */
export function taskToFormValues(task) {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: TASK_STATUSES.includes(task?.status) ? task.status : "todo",
    priority: TASK_PRIORITIES.includes(task?.priority) ? task.priority : "medium",
    projectId: task?.projectId ?? "",
    dueDate: task?.dueDate ?? "",
  };
}

/**
 * Validação de cliente. Devolve erros por campo para associar às mensagens.
 * @param {Record<string, unknown>} [values]
 * @returns {{ valid: boolean, errors: Record<string, string> }}
 */
export function validateTaskForm(values = {}) {
  /** @type {Record<string, string>} */
  const errors = {};
  const title = String(values.title ?? "").trim();
  const description = String(values.description ?? "").trim();
  const projectId = String(values.projectId ?? "").trim();
  const dueDate = String(values.dueDate ?? "").trim();

  if (title.length === 0) {
    errors.title = "Informe um título para a tarefa.";
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.title = `O título deve ter no máximo ${TITLE_MAX_LENGTH} caracteres.`;
  }

  if (description.length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `A descrição deve ter no máximo ${DESCRIPTION_MAX_LENGTH} caracteres.`;
  }

  if (!TASK_STATUSES.includes(values.status)) {
    errors.status = "Selecione um status válido.";
  }

  if (!TASK_PRIORITIES.includes(values.priority)) {
    errors.priority = "Selecione uma prioridade válida.";
  }

  if (projectId.length > PROJECT_MAX_LENGTH) {
    errors.projectId = `O projeto deve ter no máximo ${PROJECT_MAX_LENGTH} caracteres.`;
  }

  if (dueDate !== "" && !isIsoCalendarDate(dueDate)) {
    errors.dueDate = "Informe uma data válida (AAAA-MM-DD).";
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/** @param {string} value */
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

/** Converte valores do formulário no corpo esperado pela API. */
export function toTaskPayload(values = {}) {
  return {
    title: String(values.title ?? "").trim(),
    description: String(values.description ?? "").trim(),
    status: values.status || "todo",
    priority: values.priority || "medium",
    projectId: String(values.projectId ?? "").trim() || null,
    dueDate: String(values.dueDate ?? "").trim() || null,
  };
}

/** Ordena por criação (mais recentes primeiro), com desempate estável pelo id. */
export function sortTasks(tasks = []) {
  return [...tasks].sort((a, b) => {
    const byCreatedAt = String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
    return byCreatedAt !== 0 ? byCreatedAt : String(a.id).localeCompare(String(b.id));
  });
}

/** Filtra por status e projeto, sem mutar a lista original. */
export function filterTasks(tasks = [], filters = {}) {
  const status = String(filters.status ?? "").trim().toLowerCase();
  const projectId = String(filters.projectId ?? "").trim().toLowerCase();

  return tasks.filter((task) => {
    if (status && task.status !== status) return false;
    if (projectId && String(task.projectId ?? "").toLowerCase() !== projectId) return false;
    return true;
  });
}

/** @param {string} status */
export function statusLabel(status) {
  return STATUS_LABELS[status] ?? "Status desconhecido";
}

/** @param {string} priority */
export function priorityLabel(priority) {
  return PRIORITY_LABELS[priority] ?? TEXT_FALLBACK;
}

/** Formata `YYYY-MM-DD` como `DD/MM/AAAA` sem depender do fuso horário. */
export function formatDueDate(value) {
  if (!value || !isIsoCalendarDate(value)) return "Sem prazo";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

/** Formata um timestamp ISO em texto estável (UTC), usado nos detalhes. */
export function formatTimestamp(value) {
  if (typeof value !== "string" || value.length < 16) return TEXT_FALLBACK;
  const normalized = value.replace("T", " ");
  const [date, time = ""] = normalized.split(" ");
  const [year, month, day] = date.split("-");
  if (!year || !month || !day) return TEXT_FALLBACK;
  return `${day}/${month}/${year} ${time.slice(0, 5)} UTC`;
}

/** Texto usado em `aria-label` dos botões de ação de cada item da lista. */
export function taskActionLabel(action, task) {
  const title = task?.title ?? "tarefa sem título";
  const labels = {
    details: `Ver detalhes da tarefa ${title}`,
    edit: `Editar tarefa ${title}`,
    delete: `Excluir tarefa ${title}`,
  };
  return labels[action] ?? `${action} ${title}`;
}

/** Resumo curto exibido na lista. */
export function taskSummary(task) {
  const description = String(task?.description ?? "").trim();
  if (description.length === 0) return "Sem descrição.";
  return description.length > 140 ? `${description.slice(0, 137)}...` : description;
}
