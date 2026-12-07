/**
 * Helpers puros de apresentacao e validacao de formulario.
 * Sem acesso ao DOM, para poderem ser testados com `node --test`.
 */

export const STATUS_LABELS = Object.freeze({
  pending: 'Pendente',
  in_progress: 'Em andamento',
  done: 'Concluída',
});

export const PRIORITY_LABELS = Object.freeze({
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
});

export const TITLE_MAX_LENGTH = 120;
export const DESCRIPTION_MAX_LENGTH = 2000;
export const PROJECT_MAX_LENGTH = 80;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function formatStatus(status) {
  return STATUS_LABELS[status] ?? 'Estado desconhecido';
}

export function formatPriority(priority) {
  return PRIORITY_LABELS[priority] ?? 'Prioridade desconhecida';
}

export function formatDueDate(value) {
  if (!value) return 'Sem prazo definido';
  const match = DATE_PATTERN.exec(value);
  if (!match) return 'Data inválida';
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function formatTaskCount(total) {
  return total === 1 ? '1 tarefa' : `${total} tarefas`;
}

/**
 * Validacao de cliente: feedback rápido, sem substituir a validacao do servidor.
 * Devolve um mapa campo -> mensagem; vazio quando nao ha erros.
 */
export function validateTaskForm(values = {}) {
  const errors = {};

  const title = (values.title ?? '').trim();
  if (title.length === 0) {
    errors.title = 'Informe um título para a tarefa.';
  } else if (title.length > TITLE_MAX_LENGTH) {
    errors.title = `O título deve ter no máximo ${TITLE_MAX_LENGTH} caracteres.`;
  }

  const description = values.description ?? '';
  if (description.length > DESCRIPTION_MAX_LENGTH) {
    errors.description = `A descrição deve ter no máximo ${DESCRIPTION_MAX_LENGTH} caracteres.`;
  }

  const projectId = (values.projectId ?? '').trim();
  if (projectId.length > PROJECT_MAX_LENGTH) {
    errors.projectId = `O projeto deve ter no máximo ${PROJECT_MAX_LENGTH} caracteres.`;
  }

  const dueDate = (values.dueDate ?? '').trim();
  if (dueDate.length > 0 && !DATE_PATTERN.test(dueDate)) {
    errors.dueDate = 'Use uma data no formato AAAA-MM-DD.';
  }

  if (values.status && !(values.status in STATUS_LABELS)) {
    errors.status = 'Selecione um estado válido.';
  }

  if (values.priority && !(values.priority in PRIORITY_LABELS)) {
    errors.priority = 'Selecione uma prioridade válida.';
  }

  return errors;
}

export function hasErrors(errors) {
  return Object.keys(errors ?? {}).length > 0;
}
