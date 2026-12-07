/**
 * Camada de dominio da tarefa: regras de validacao e invariantes que devem
 * valer independentemente do transporte (HTTP) ou da persistencia (arquivo).
 */

export const TASK_STATUSES = Object.freeze(['pending', 'in_progress', 'done']);
export const TASK_PRIORITIES = Object.freeze(['low', 'medium', 'high']);

export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const PROJECT_MAX_LENGTH = 80;

const DEFAULT_STATUS = 'pending';
const DEFAULT_PRIORITY = 'medium';
const DUE_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Erro de validacao de entrada. `details` traz um item por campo invalido,
 * permitindo que a UI associe a mensagem ao campo correto.
 */
export class ValidationError extends Error {
  constructor(details) {
    const list = Array.isArray(details) && details.length > 0
      ? details
      : [{ field: 'body', message: 'Dados invalidos.' }];
    super(list[0].message);
    this.name = 'ValidationError';
    this.details = list;
  }
}

function parseTitle(value, errors) {
  if (typeof value !== 'string') {
    errors.push({ field: 'title', message: 'O titulo e obrigatorio.' });
    return '';
  }
  const title = value.trim();
  if (title.length === 0) {
    errors.push({ field: 'title', message: 'O titulo e obrigatorio.' });
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.push({
      field: 'title',
      message: `O titulo deve ter no maximo ${TITLE_MAX_LENGTH} caracteres.`,
    });
  }
  return title;
}

function parseDescription(value, errors) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') {
    errors.push({ field: 'description', message: 'A descricao deve ser um texto.' });
    return '';
  }
  const description = value.trim();
  if (description.length > DESCRIPTION_MAX_LENGTH) {
    errors.push({
      field: 'description',
      message: `A descricao deve ter no maximo ${DESCRIPTION_MAX_LENGTH} caracteres.`,
    });
  }
  return description;
}

function parseEnum(value, allowed, field, fallback, errors) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value !== 'string' || !allowed.includes(value)) {
    errors.push({ field, message: `Valores aceitos: ${allowed.join(', ')}.` });
    return fallback;
  }
  return value;
}

function parseOptionalText(value, maxLength, field, errors) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') {
    errors.push({ field, message: 'Informe um texto.' });
    return null;
  }
  const text = value.trim();
  if (text.length === 0) return null;
  if (text.length > maxLength) {
    errors.push({ field, message: `Use no maximo ${maxLength} caracteres.` });
    return null;
  }
  return text;
}

function isValidDueDate(value) {
  if (!DUE_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day
  );
}

function parseDueDate(value, errors) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string' || !isValidDueDate(value)) {
    errors.push({ field: 'dueDate', message: 'Use uma data valida no formato AAAA-MM-DD.' });
    return null;
  }
  return value;
}

/**
 * Normaliza e valida a entrada de criacao/atualizacao de tarefa.
 * Lança ValidationError com todos os campos invalidos encontrados.
 *
 * A atualizacao (PUT) e um replace completo: campos opcionais ausentes
 * assumem o valor predefinido.
 */
export function parseTaskInput(input = {}, { defaults = {} } = {}) {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new ValidationError([{ field: 'body', message: 'Envie um objeto JSON com os dados da tarefa.' }]);
  }

  const errors = [];
  const data = {
    title: parseTitle(input.title ?? defaults.title, errors),
    description: parseDescription(input.description ?? defaults.description, errors),
    status: parseEnum(input.status ?? defaults.status, TASK_STATUSES, 'status', DEFAULT_STATUS, errors),
    priority: parseEnum(input.priority ?? defaults.priority, TASK_PRIORITIES, 'priority', DEFAULT_PRIORITY, errors),
    projectId: parseOptionalText(input.projectId ?? defaults.projectId, PROJECT_MAX_LENGTH, 'projectId', errors),
    dueDate: parseDueDate(input.dueDate ?? defaults.dueDate, errors),
  };

  if (errors.length > 0) throw new ValidationError(errors);
  return data;
}

/**
 * Cria a entidade tarefa ja normalizada a partir dos dados validados.
 */
export function createTask({ id, data, now }) {
  if (typeof id !== 'string' || id.trim().length === 0) {
    throw new Error('createTask requer um id valido.');
  }
  if (typeof now !== 'string' || now.trim().length === 0) {
    throw new Error('createTask requer um timestamp de criacao.');
  }
  return {
    id,
    title: data.title,
    description: data.description,
    status: data.status,
    priority: data.priority,
    projectId: data.projectId,
    dueDate: data.dueDate,
    createdAt: now,
    updatedAt: now,
  };
}
