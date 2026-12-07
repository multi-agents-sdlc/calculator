import { createTask, deleteTask, listTasks, updateTask } from './api.js';
import {
  formatDateTime,
  formatDueDate,
  formatPriority,
  formatStatus,
  formatTaskCount,
  hasErrors,
  validateTaskForm,
} from './taskFormat.js';

const FIELDS = ['title', 'description', 'status', 'priority', 'projectId', 'dueDate'];

const state = {
  tasks: [],
  editingId: null,
  detailsId: null,
  pendingDeleteId: null,
  loading: false,
};

const el = {
  list: document.getElementById('task-list'),
  empty: document.getElementById('task-empty'),
  count: document.getElementById('task-count'),
  listStatus: document.getElementById('list-status'),
  retry: document.getElementById('list-retry'),
  feedback: document.getElementById('feedback'),
  createButton: document.getElementById('create-task'),
  taskDialog: document.getElementById('task-dialog'),
  taskForm: document.getElementById('task-form'),
  dialogTitle: document.getElementById('task-dialog-title'),
  formError: document.getElementById('form-error'),
  submitButton: document.getElementById('task-submit'),
  cancelButton: document.getElementById('task-cancel'),
  detailsDialog: document.getElementById('details-dialog'),
  detailsTitle: document.getElementById('details-title'),
  detailsBody: document.getElementById('details-body'),
  detailsEdit: document.getElementById('details-edit'),
  detailsDelete: document.getElementById('details-delete'),
  detailsClose: document.getElementById('details-close'),
  confirmDialog: document.getElementById('confirm-dialog'),
  confirmMessage: document.getElementById('confirm-message'),
  confirmError: document.getElementById('confirm-error'),
  confirmCancel: document.getElementById('confirm-cancel'),
  confirmDelete: document.getElementById('confirm-delete'),
};

function announce(message) {
  el.feedback.textContent = message;
}

function findTask(id) {
  return state.tasks.find((task) => task.id === id) ?? null;
}

function upsertTask(task) {
  const index = state.tasks.findIndex((item) => item.id === task.id);
  if (index === -1) {
    state.tasks = [task, ...state.tasks];
    return;
  }
  state.tasks = state.tasks.map((item) => (item.id === task.id ? task : item));
}

function renderList() {
  el.list.replaceChildren();
  el.count.textContent = formatTaskCount(state.tasks.length);
  el.empty.hidden = state.tasks.length > 0;
  for (const task of state.tasks) {
    el.list.append(renderTaskItem(task));
  }
}

function renderTaskItem(task) {
  const item = document.createElement('li');
  item.className = 'task-item';
  item.dataset.id = task.id;
  item.dataset.status = task.status;

  const main = document.createElement('div');
  main.className = 'task-item__main';

  const titleButton = document.createElement('button');
  titleButton.type = 'button';
  titleButton.className = 'task-item__title';
  titleButton.dataset.action = 'details';
  titleButton.textContent = task.title;
  titleButton.setAttribute('aria-label', `Ver detalhes da tarefa ${task.title}`);
  main.append(titleButton);

  const meta = document.createElement('p');
  meta.className = 'task-item__meta';
  meta.textContent = [
    formatStatus(task.status),
    `Prioridade ${formatPriority(task.priority)}`,
    task.projectId ? `Projeto ${task.projectId}` : 'Sem projeto',
    `Prazo: ${formatDueDate(task.dueDate)}`,
  ].join(' · ');
  main.append(meta);

  if (task.description) {
    const description = document.createElement('p');
    description.className = 'task-item__description';
    description.textContent = task.description;
    main.append(description);
  }

  const actions = document.createElement('div');
  actions.className = 'task-item__actions';

  const editButton = document.createElement('button');
  editButton.type = 'button';
  editButton.className = 'button button--ghost';
  editButton.dataset.action = 'edit';
  editButton.textContent = 'Editar';
  editButton.setAttribute('aria-label', `Editar a tarefa ${task.title}`);

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'button button--ghost';
  deleteButton.dataset.action = 'delete';
  deleteButton.textContent = 'Excluir';
  deleteButton.setAttribute('aria-label', `Excluir a tarefa ${task.title}`);

  actions.append(editButton, deleteButton);

  item.append(main, actions);
  return item;
}

function renderDetails(task) {
  el.detailsTitle.textContent = task.title;
  el.detailsTitle.dataset.taskId = task.id;
  el.detailsBody.replaceChildren();

  const rows = [
    ['Título', task.title],
    ['Descrição', task.description || 'Sem descrição'],
    ['Estado', formatStatus(task.status)],
    ['Prioridade', formatPriority(task.priority)],
    ['Projeto', task.projectId || 'Sem projeto'],
    ['Prazo', formatDueDate(task.dueDate)],
    ['Criada em', formatDateTime(task.createdAt)],
    ['Atualizada em', formatDateTime(task.updatedAt)],
  ];

  for (const [label, value] of rows) {
    const term = document.createElement('dt');
    term.textContent = label;
    const definition = document.createElement('dd');
    definition.textContent = value;
    el.detailsBody.append(term, definition);
  }
}

function clearFieldErrors() {
  for (const field of FIELDS) {
    const input = document.getElementById(`task-${field}`);
    const error = document.getElementById(`task-${field}-error`);
    if (input) input.removeAttribute('aria-invalid');
    if (error) error.textContent = '';
  }
}

function showFieldErrors(errors) {
  clearFieldErrors();
  let firstInvalid = null;
  for (const [field, message] of Object.entries(errors)) {
    const input = document.getElementById(`task-${field}`);
    const error = document.getElementById(`task-${field}-error`);
    if (!input || !error) continue;
    error.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    if (!firstInvalid) firstInvalid = input;
  }
  if (firstInvalid) firstInvalid.focus();
}

function hideFormError() {
  el.formError.textContent = '';
  el.formError.hidden = true;
}

function showFormError(message) {
  el.formError.textContent = message;
  el.formError.hidden = false;
}

function setSubmitting(submitting, label) {
  el.submitButton.disabled = submitting;
  el.submitButton.textContent = submitting ? 'Salvando…' : label;
}

function openForm(task = null) {
  state.editingId = task ? task.id : null;
  el.dialogTitle.textContent = task ? 'Editar tarefa' : 'Nova tarefa';
  hideFormError();
  clearFieldErrors();
  el.taskForm.reset();

  el.taskForm.elements.title.value = task?.title ?? '';
  el.taskForm.elements.description.value = task?.description ?? '';
  el.taskForm.elements.status.value = task?.status ?? 'pending';
  el.taskForm.elements.priority.value = task?.priority ?? 'medium';
  el.taskForm.elements.projectId.value = task?.projectId ?? '';
  el.taskForm.elements.dueDate.value = task?.dueDate ?? '';
  el.taskForm.elements.status.disabled = false;
  el.taskForm.elements.priority.disabled = false;

  setSubmitting(false, task ? 'Salvar alterações' : 'Criar tarefa');
  el.taskDialog.showModal();
  el.taskForm.elements.title.focus();
}

function readFormValues() {
  return {
    title: el.taskForm.elements.title.value,
    description: el.taskForm.elements.description.value,
    status: el.taskForm.elements.status.value,
    priority: el.taskForm.elements.priority.value,
    projectId: el.taskForm.elements.projectId.value,
    dueDate: el.taskForm.elements.dueDate.value,
  };
}

function mapServerDetails(error) {
  if (!Array.isArray(error.details) || error.details.length === 0) return;
  const fieldErrors = {};
  for (const detail of error.details) {
    if (detail && typeof detail.field === 'string' && typeof detail.message === 'string') {
      fieldErrors[detail.field] = detail.message;
    }
  }
  if (hasErrors(fieldErrors)) showFieldErrors(fieldErrors);
}

async function handleSubmit(event) {
  event.preventDefault();
  if (el.submitButton.disabled) return;

  const values = readFormValues();
  const errors = validateTaskForm(values);
  if (hasErrors(errors)) {
    showFieldErrors(errors);
    hideFormError();
    announce('Corrija os campos destacados para salvar a tarefa.');
    return;
  }

  const payload = {
    title: values.title.trim(),
    description: values.description.trim(),
    status: values.status,
    priority: values.priority,
    projectId: values.projectId.trim() || null,
    dueDate: values.dueDate.trim() || null,
  };

  const editing = Boolean(state.editingId);
  const buttonLabel = editing ? 'Salvar alterações' : 'Criar tarefa';
  setSubmitting(true, buttonLabel);
  hideFormError();

  try {
    const saved = editing
      ? await updateTask(state.editingId, payload)
      : await createTask(payload);
    upsertTask(saved);
    renderList();
    el.taskDialog.close();
    state.editingId = null;
    announce(editing ? 'Tarefa atualizada com sucesso.' : 'Tarefa criada com sucesso.');
  } catch (error) {
    showFormError(error?.message ?? 'Não foi possível salvar a tarefa. Tente novamente.');
    mapServerDetails(error);
  } finally {
    setSubmitting(false, buttonLabel);
  }
}

function openDeleteConfirmation(task) {
  state.pendingDeleteId = task.id;
  el.confirmMessage.textContent = `A tarefa “${task.title}” será removida definitivamente. Deseja continuar?`;
  el.confirmError.textContent = '';
  el.confirmError.hidden = true;
  el.confirmDelete.disabled = false;
  el.confirmDialog.showModal();
  el.confirmCancel.focus();
}

async function handleDeleteConfirm() {
  const id = state.pendingDeleteId;
  if (!id) return;

  el.confirmDelete.disabled = true;
  el.confirmDelete.textContent = 'Excluindo…';
  el.confirmError.hidden = true;

  try {
    await deleteTask(id);
    state.tasks = state.tasks.filter((task) => task.id !== id);
    if (state.detailsId === id) state.detailsId = null;
    renderList();
    el.confirmDialog.close();
    announce('Tarefa excluída com sucesso.');
  } catch (error) {
    el.confirmError.textContent = error?.message ?? 'Não foi possível excluir a tarefa.';
    el.confirmError.hidden = false;
  } finally {
    state.pendingDeleteId = null;
    el.confirmDelete.disabled = false;
    el.confirmDelete.textContent = 'Excluir tarefa';
  }
}

function handleListClick(event) {
  const trigger = event.target.closest('[data-action]');
  if (!trigger) return;
  const item = trigger.closest('.task-item');
  if (!item) return;
  const task = findTask(item.dataset.id);
  if (!task) return;

  if (trigger.dataset.action === 'details') {
    state.detailsId = task.id;
    renderDetails(task);
    el.detailsDialog.showModal();
    return;
  }
  if (trigger.dataset.action === 'edit') {
    openForm(task);
    return;
  }
  if (trigger.dataset.action === 'delete') {
    openDeleteConfirmation(task);
  }
}

async function loadTasks() {
  if (state.loading) return;
  state.loading = true;
  el.listStatus.textContent = 'Carregando tarefas…';
  el.retry.hidden = true;

  try {
    state.tasks = await listTasks();
    el.listStatus.textContent = '';
    renderList();
  } catch {
    el.list.replaceChildren();
    el.empty.hidden = true;
    el.count.textContent = '0 tarefas';
    el.listStatus.textContent = 'Não foi possível carregar as tarefas.';
    el.retry.hidden = false;
  } finally {
    state.loading = false;
  }
}

function bindEvents() {
  el.createButton.addEventListener('click', () => openForm());
  el.retry.addEventListener('click', () => {
    loadTasks();
  });
  el.list.addEventListener('click', handleListClick);
  el.taskForm.addEventListener('submit', handleSubmit);
  el.cancelButton.addEventListener('click', () => {
    el.taskDialog.close();
    state.editingId = null;
  });

  el.detailsClose.addEventListener('click', () => el.detailsDialog.close());
  el.detailsEdit.addEventListener('click', () => {
    const task = findTask(state.detailsId);
    el.detailsDialog.close();
    if (task) openForm(task);
  });
  el.detailsDelete.addEventListener('click', () => {
    const task = findTask(state.detailsId);
    el.detailsDialog.close();
    if (task) openDeleteConfirmation(task);
  });

  el.confirmCancel.addEventListener('click', () => {
    state.pendingDeleteId = null;
    el.confirmDialog.close();
  });
  el.confirmDelete.addEventListener('click', handleDeleteConfirm);

  el.taskDialog.addEventListener('close', () => {
    state.editingId = null;
    hideFormError();
    clearFieldErrors();
  });
}

function boot() {
  bindEvents();
  loadTasks();
}

boot();
