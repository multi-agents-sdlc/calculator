import {
  PRIORITY,
  PRIORITY_LABELS,
  STATUS,
  STATUS_LABELS,
  ValidationError,
  validateTaskInput,
} from './domain/task.js';
import { createTaskService } from './domain/taskService.js';
import {
  createLocalStorageTaskRepository,
  createMemoryStorage,
} from './data/localStorageTaskRepository.js';

const elements = {
  createButton: document.getElementById('create-task-button'),
  list: document.getElementById('task-list'),
  summary: document.getElementById('task-summary'),
  emptyState: document.getElementById('empty-state'),
  listError: document.getElementById('list-error'),
  listErrorMessage: document.getElementById('list-error-message'),
  retryButton: document.getElementById('reload-button'),
  storageWarning: document.getElementById('storage-warning'),
  liveRegion: document.getElementById('live-region'),
  detailsDialog: document.getElementById('details-dialog'),
  detailsTitle: document.getElementById('details-title'),
  detailsFields: {
    title: document.getElementById('details-task-title'),
    project: document.getElementById('details-task-project'),
    status: document.getElementById('details-task-status'),
    priority: document.getElementById('details-task-priority'),
    dueDate: document.getElementById('details-task-due-date'),
    description: document.getElementById('details-task-description'),
    updatedAt: document.getElementById('details-task-updated-at'),
  },
  detailsEditButton: document.getElementById('details-edit-button'),
  formDialog: document.getElementById('form-dialog'),
  formTitle: document.getElementById('form-dialog-title'),
  form: document.getElementById('task-form'),
  formError: document.getElementById('form-error'),
  formSubmit: document.getElementById('form-submit'),
  deleteDialog: document.getElementById('delete-dialog'),
  deleteTaskTitle: document.getElementById('delete-task-title'),
  deleteError: document.getElementById('delete-error'),
  deleteConfirm: document.getElementById('delete-confirm'),
};

const fields = [
  'title',
  'project',
  'priority',
  'status',
  'dueDate',
  'description',
];

const state = {
  tasks: [],
  loading: true,
  loadError: null,
  editingId: null,
  detailsId: null,
  pendingDeleteId: null,
};

const service = createService();

function createService() {
  let storage;
  try {
    const probeKey = '__task-manager-probe__';
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    storage = window.localStorage;
  } catch {
    storage = createMemoryStorage();
    if (elements.storageWarning) {
      elements.storageWarning.hidden = false;
    }
  }

  const repository = createLocalStorageTaskRepository(storage);
  return createTaskService(repository);
}

function announce(message) {
  if (!elements.liveRegion) return;
  elements.liveRegion.textContent = '';
  // Pequeno atraso permite que leitores de ecrã anunciem mensagens repetidas.
  window.setTimeout(() => {
    elements.liveRegion.textContent = message;
  }, 50);
}

function formatDate(isoDate) {
  if (!isoDate) return 'Sem prazo definido';
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'medium', timeZone: 'UTC' }).format(date);
}

function formatTimestamp(isoTimestamp) {
  if (!isoTimestamp) return '—';
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

function findTask(id) {
  return state.tasks.find((task) => task.id === id) ?? null;
}

/* ------------------------------- Renderização ------------------------------ */

function render() {
  renderSummary();
  renderList();
}

function renderSummary() {
  if (!elements.summary) return;

  if (state.loading) {
    elements.summary.textContent = 'A carregar tarefas…';
    return;
  }

  if (state.loadError) {
    elements.summary.textContent = 'Não foi possível carregar as tarefas.';
    return;
  }

  const total = state.tasks.length;
  const done = state.tasks.filter((task) => task.status === STATUS.DONE).length;
  const label = total === 1 ? 'tarefa' : 'tarefas';
  elements.summary.textContent = `${total} ${label} no total · ${done} concluída(s)`;
}

function renderList() {
  const list = elements.list;
  if (!list) return;

  list.replaceChildren();
  list.setAttribute('aria-busy', String(state.loading));

  const hasError = Boolean(state.loadError);
  if (elements.listError) {
    elements.listError.hidden = !hasError;
  }
  if (hasError && elements.listErrorMessage) {
    elements.listErrorMessage.textContent = state.loadError;
  }

  if (state.loading) {
    const loading = document.createElement('li');
    loading.className = 'task-list__message';
    loading.textContent = 'A carregar tarefas…';
    list.append(loading);
    if (elements.emptyState) elements.emptyState.hidden = true;
    return;
  }

  if (hasError) {
    if (elements.emptyState) elements.emptyState.hidden = true;
    return;
  }

  const isEmpty = state.tasks.length === 0;
  if (elements.emptyState) {
    elements.emptyState.hidden = !isEmpty;
  }

  const items = document.createDocumentFragment();
  for (const task of state.tasks) {
    items.append(createTaskItem(task));
  }
  list.append(items);
}

function createTaskItem(task) {
  const item = document.createElement('li');
  item.className = 'task';
  item.dataset.priority = task.priority;
  item.dataset.status = task.status;

  const main = document.createElement('div');
  main.className = 'task__main';

  const titleButton = document.createElement('button');
  titleButton.type = 'button';
  titleButton.className = 'task__title';
  titleButton.textContent = task.title;
  titleButton.addEventListener('click', () => openDetails(task.id));
  main.append(titleButton);

  const meta = document.createElement('ul');
  meta.className = 'task__meta';

  meta.append(
    createChip('Projeto', task.project || 'Sem projeto'),
    createChip('Prioridade', PRIORITY_LABELS[task.priority] ?? task.priority),
    createChip('Estado', STATUS_LABELS[task.status] ?? task.status),
    createChip('Prazo', formatDate(task.dueDate)),
  );

  main.append(meta);
  item.append(main);

  const actions = document.createElement('div');
  actions.className = 'task__actions';

  const detailsButton = document.createElement('button');
  detailsButton.type = 'button';
  detailsButton.className = 'button button--ghost';
  detailsButton.textContent = 'Ver detalhes';
  detailsButton.setAttribute('aria-label', `Ver detalhes da tarefa ${task.title}`);
  detailsButton.addEventListener('click', () => openDetails(task.id));

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'button';
  editButton.textContent = 'Editar';
  editButton.setAttribute('aria-label', `Editar tarefa ${task.title}`);
  editButton.addEventListener('click', () => openForm(task));

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'button button--danger';
  deleteButton.textContent = 'Excluir';
  deleteButton.setAttribute('aria-label', `Excluir tarefa ${task.title}`);
  deleteButton.addEventListener('click', () => openDelete(task));

  actions.append(detailsButton, editButton, deleteButton);
  item.append(actions);

  return item;
}

function createChip(label, value) {
  const li = document.createElement('li');
  li.className = 'chip';

  const labelSpan = document.createElement('span');
  labelSpan.className = 'chip__label';
  labelSpan.textContent = `${label}:`;

  const valueSpan = document.createElement('span');
  valueSpan.className = 'chip__value';
  valueSpan.textContent = value;

  li.append(labelSpan, valueSpan);
  return li;
}

/* --------------------------------- Dados ---------------------------------- */

async function loadTasks() {
  state.loading = true;
  state.loadError = null;
  render();

  try {
    state.tasks = await service.listTasks();
  } catch (error) {
    state.loadError = describeError(error, 'Falha ao carregar as tarefas salvas.');
    state.tasks = [];
  } finally {
    state.loading = false;
    render();
  }
}

function describeError(error, fallback) {
  if (error instanceof ValidationError) {
    return 'Verifique os campos destacados.';
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

/* -------------------------------- Detalhes -------------------------------- */

async function openDetails(id) {
  const task = findTask(id);
  if (!task || !elements.detailsDialog) return;

  state.detailsId = id;
  elements.detailsTitle.textContent = task.title;
  elements.detailsFields.title.textContent = task.title;
  elements.detailsFields.project.textContent = task.project || 'Sem projeto';
  elements.detailsFields.status.textContent = STATUS_LABELS[task.status] ?? task.status;
  elements.detailsFields.priority.textContent = PRIORITY_LABELS[task.priority] ?? task.priority;
  elements.detailsFields.dueDate.textContent = formatDate(task.dueDate);
  elements.detailsFields.description.textContent = task.description || 'Sem descrição.';
  elements.detailsFields.updatedAt.textContent = formatTimestamp(task.updatedAt);

  elements.detailsDialog.showModal();
}

/* -------------------------------- Formulário ------------------------------ */

function openForm(task = null) {
  if (!elements.formDialog || !elements.form) return;

  state.editingId = task?.id ?? null;
  elements.form.reset();
  clearFieldErrors();
  setFormError('');
  elements.formTitle.textContent = task ? 'Editar tarefa' : 'Nova tarefa';
  elements.formSubmit.textContent = task ? 'Salvar alterações' : 'Criar tarefa';

  if (task) {
    elements.form.elements.title.value = task.title;
    elements.form.elements.project.value = task.project;
    elements.form.elements.priority.value = task.priority;
    elements.form.elements.status.value = task.status;
    elements.form.elements.dueDate.value = task.dueDate ?? '';
    elements.form.elements.description.value = task.description;
  } else {
    elements.form.elements.priority.value = PRIORITY.MEDIUM;
    elements.form.elements.status.value = STATUS.TODO;
  }

  elements.formDialog.showModal();
  elements.form.elements.title.focus();
}

function readFormValues() {
  const form = elements.form;
  return {
    title: form.elements.title.value,
    project: form.elements.project.value,
    priority: form.elements.priority.value,
    status: form.elements.status.value,
    dueDate: form.elements.dueDate.value,
    description: form.elements.description.value,
  };
}

function clearFieldErrors() {
  for (const name of fields) {
    const input = elements.form?.elements?.[name];
    const error = document.getElementById(`task-${name}-error`);
    if (input) input.removeAttribute('aria-invalid');
    if (error) {
      error.textContent = '';
      error.hidden = true;
    }
  }
}

function showFieldErrors(fieldErrors) {
  clearFieldErrors();
  let firstInvalid = null;

  for (const [name, message] of Object.entries(fieldErrors)) {
    const input = elements.form?.elements?.[name];
    const error = document.getElementById(`task-${name}-error`);
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      if (!firstInvalid) firstInvalid = input;
    }
    if (error) {
      error.textContent = message;
      error.hidden = false;
    }
  }

  firstInvalid?.focus();
  announce('Não foi possível salvar: verifique os campos destacados.');
}

function setFormError(message) {
  if (!elements.formError) return;
  elements.formError.textContent = message;
  elements.formError.hidden = !message;
}

async function handleSubmit(event) {
  event.preventDefault();
  setFormError('');

  const values = readFormValues();

  try {
    validateTaskInput(values);
  } catch (error) {
    if (error instanceof ValidationError) {
      showFieldErrors(error.fieldErrors);
      return;
    }
    throw error;
  }

  clearFieldErrors();
  elements.formSubmit.disabled = true;
  const previousLabel = elements.formSubmit.textContent;
  elements.formSubmit.textContent = state.editingId ? 'Salvando…' : 'Criando…';

  try {
    if (state.editingId) {
      await service.updateTask(state.editingId, values);
      announce('Tarefa atualizada com sucesso.');
    } else {
      await service.createTask(values);
      announce('Tarefa criada com sucesso.');
    }
    elements.formDialog.close();
    await loadTasks();
  } catch (error) {
    if (error instanceof ValidationError) {
      showFieldErrors(error.fieldErrors);
    } else {
      setFormError(describeError(error, 'Não foi possível salvar a tarefa. Tente novamente.'));
    }
  } finally {
    elements.formSubmit.disabled = false;
    elements.formSubmit.textContent = previousLabel;
  }
}

/* --------------------------------- Exclusão ------------------------------- */

function openDelete(task) {
  if (!elements.deleteDialog) return;

  state.pendingDeleteId = task.id;
  elements.deleteTaskTitle.textContent = task.title;
  if (elements.deleteError) {
    elements.deleteError.textContent = '';
    elements.deleteError.hidden = true;
  }
  elements.deleteDialog.showModal();
}

async function confirmDelete() {
  const id = state.pendingDeleteId;
  if (!id) return;

  elements.deleteConfirm.disabled = true;
  try {
    await service.deleteTask(id);
    state.pendingDeleteId = null;
    elements.deleteDialog.close();
    announce('Tarefa excluída.');
    await loadTasks();
  } catch (error) {
    if (elements.deleteError) {
      elements.deleteError.textContent = describeError(
        error,
        'Não foi possível excluir a tarefa. Tente novamente.',
      );
      elements.deleteError.hidden = false;
    }
  } finally {
    elements.deleteConfirm.disabled = false;
  }
}

/* --------------------------------- Eventos -------------------------------- */

elements.createButton?.addEventListener('click', () => openForm());
elements.retryButton?.addEventListener('click', () => {
  loadTasks();
});
elements.form?.addEventListener('submit', handleSubmit);
elements.deleteConfirm?.addEventListener('click', confirmDelete);

elements.detailsEditButton?.addEventListener('click', () => {
  const task = findTask(state.detailsId);
  elements.detailsDialog.close();
  if (task) openForm(task);
});

elements.deleteDialog?.addEventListener('close', () => {
  state.pendingDeleteId = null;
});

for (const closeButton of document.querySelectorAll('[data-close]')) {
  closeButton.addEventListener('click', () => {
    closeButton.closest('dialog')?.close();
  });
}

document.documentElement.setAttribute('data-app-ready', '');

loadTasks();
