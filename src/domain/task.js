/**
 * Regras de domínio da tarefa.
 *
 * Este módulo é agnóstico de transporte (DOM) e de persistência (localStorage),
 * para que as mesmas invariantes sejam reutilizadas pela UI e pelos testes.
 */

export const PRIORITY = Object.freeze({
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
});

export const PRIORITY_LABELS = Object.freeze({
  [PRIORITY.LOW]: 'Baixa',
  [PRIORITY.MEDIUM]: 'Média',
  [PRIORITY.HIGH]: 'Alta',
});

export const STATUS = Object.freeze({
  TODO: 'todo',
  IN_PROGRESS: 'in_progress',
  DONE: 'done',
});

export const STATUS_LABELS = Object.freeze({
  [STATUS.TODO]: 'A fazer',
  [STATUS.IN_PROGRESS]: 'Em progresso',
  [STATUS.DONE]: 'Concluída',
});

export const LIMITS = Object.freeze({
  title: Object.freeze({ min: 3, max: 120 }),
  description: Object.freeze({ max: 2000 }),
  project: Object.freeze({ max: 60 }),
});

const PRIORITY_ORDER = Object.freeze({
  [PRIORITY.HIGH]: 0,
  [PRIORITY.MEDIUM]: 1,
  [PRIORITY.LOW]: 2,
});

const STATUS_ORDER = Object.freeze({
  [STATUS.IN_PROGRESS]: 0,
  [STATUS.TODO]: 1,
  [STATUS.DONE]: 2,
});

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Erro de validação com detalhe por campo, para mapear na UI. */
export class ValidationError extends Error {
  constructor(fieldErrors) {
    super('Os dados da tarefa são inválidos.');
    this.name = 'ValidationError';
    this.fieldErrors = { ...fieldErrors };
  }
}

/** Erro para operações sobre tarefas inexistentes. */
export class NotFoundError extends Error {
  constructor(id) {
    super(`Tarefa não encontrada: ${id}`);
    this.name = 'NotFoundError';
    this.id = id;
  }
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/** Verifica se a string é uma data real no formato AAAA-MM-DD. */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_PATTERN.test(value)) {
    return false;
  }

  const [year, month, day] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

/**
 * Normaliza e valida a entrada de criação/edição.
 * Lança ValidationError com erros por campo; devolve apenas campos conhecidos.
 */
export function validateTaskInput(input = {}) {
  const title = normalizeText(input.title);
  const description = normalizeText(input.description);
  const project = normalizeText(input.project);
  const priority = normalizeText(input.priority) || PRIORITY.MEDIUM;
  const status = normalizeText(input.status) || STATUS.TODO;
  const dueDate = normalizeText(input.dueDate);

  const fieldErrors = {};

  if (!title) {
    fieldErrors.title = 'Informe um título para a tarefa.';
  } else if (title.length < LIMITS.title.min) {
    fieldErrors.title = `O título deve ter pelo menos ${LIMITS.title.min} caracteres.`;
  } else if (title.length > LIMITS.title.max) {
    fieldErrors.title = `O título deve ter no máximo ${LIMITS.title.max} caracteres.`;
  }

  if (description.length > LIMITS.description.max) {
    fieldErrors.description = `A descrição deve ter no máximo ${LIMITS.description.max} caracteres.`;
  }

  if (project.length > LIMITS.project.max) {
    fieldErrors.project = `O projeto deve ter no máximo ${LIMITS.project.max} caracteres.`;
  }

  if (!Object.values(PRIORITY).includes(priority)) {
    fieldErrors.priority = 'Selecione uma prioridade válida.';
  }

  if (!Object.values(STATUS).includes(status)) {
    fieldErrors.status = 'Selecione um estado válido.';
  }

  if (dueDate && !isValidIsoDate(dueDate)) {
    fieldErrors.dueDate = 'Informe uma data válida (AAAA-MM-DD).';
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ValidationError(fieldErrors);
  }

  return Object.freeze({
    title,
    description,
    project,
    priority,
    status,
    dueDate: dueDate || null,
  });
}

/** Cria o registo de domínio imutável a partir de campos já validados. */
export function createTaskRecord(fields, { id, timestamp }) {
  if (!id) {
    throw new TypeError('id é obrigatório para criar uma tarefa.');
  }

  return Object.freeze({
    id,
    title: fields.title,
    description: fields.description,
    project: fields.project,
    priority: fields.priority,
    status: fields.status,
    dueDate: fields.dueDate,
    createdAt: timestamp,
    updatedAt: timestamp,
  });
}

/** Aplica uma edição preservando identidade e data de criação. */
export function applyTaskUpdate(task, fields, { timestamp }) {
  return Object.freeze({
    ...task,
    title: fields.title,
    description: fields.description,
    project: fields.project,
    priority: fields.priority,
    status: fields.status,
    dueDate: fields.dueDate,
    updatedAt: timestamp,
  });
}

/** Ordena tarefas por estado, prioridade, prazo e título (determinístico). */
export function compareTasks(a, b) {
  const statusDiff = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
  if (statusDiff !== 0) return statusDiff;

  const priorityDiff = PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
  if (priorityDiff !== 0) return priorityDiff;

  if (a.dueDate !== b.dueDate) {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate < b.dueDate ? -1 : 1;
  }

  return a.title.localeCompare(b.title, 'pt-BR');
}
