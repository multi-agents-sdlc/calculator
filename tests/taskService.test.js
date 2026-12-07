import test from 'node:test';
import assert from 'node:assert/strict';

import { NotFoundError, ValidationError } from '../src/domain/task.js';
import { createTaskService } from '../src/domain/taskService.js';

/** Repositório em memória que respeita a porta de persistência. */
function createFakeRepository(initial = []) {
  let rows = [...initial];
  return {
    rows: () => rows,
    async readAll() {
      return rows;
    },
    async create(task) {
      rows = [...rows, task];
      return task;
    },
    async update(task) {
      rows = rows.map((row) => (row.id === task.id ? task : row));
      return task;
    },
    async remove(id) {
      rows = rows.filter((row) => row.id !== id);
    },
  };
}

function createService(repository) {
  let counter = 0;
  let clock = Date.UTC(2024, 0, 1, 12, 0, 0);
  return createTaskService(repository, {
    now: () => {
      clock += 60_000;
      return new Date(clock);
    },
    idFactory: () => {
      counter += 1;
      return `task-${counter}`;
    },
  });
}

test('lista as tarefas aplicando a ordenação do domínio', async () => {
  const repository = createFakeRepository([
    {
      id: 'a',
      title: 'Concluída',
      description: '',
      project: '',
      priority: 'high',
      status: 'done',
      dueDate: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
    {
      id: 'b',
      title: 'Em progresso',
      description: '',
      project: '',
      priority: 'low',
      status: 'in_progress',
      dueDate: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-01T00:00:00.000Z',
    },
  ]);
  const service = createService(repository);

  const tasks = await service.listTasks();

  assert.deepEqual(tasks.map((task) => task.id), ['b', 'a']);
});

test('cria a tarefa, persiste e devolve o registo normalizado', async () => {
  const repository = createFakeRepository();
  const service = createService(repository);

  const created = await service.createTask({
    title: '  Nova tarefa  ',
    description: 'Detalhe',
    project: 'App',
    priority: 'high',
    status: 'todo',
    dueDate: '2024-07-10',
  });

  assert.equal(created.id, 'task-1');
  assert.equal(created.title, 'Nova tarefa');
  assert.equal(repository.rows().length, 1);
  assert.equal(repository.rows()[0].id, 'task-1');

  const listed = await service.listTasks();
  assert.equal(listed.length, 1);
  assert.equal(listed[0].title, 'Nova tarefa');
});

test('propaga ValidationError e não persiste dados inválidos', async () => {
  const repository = createFakeRepository();
  const service = createService(repository);

  await assert.rejects(
    () => service.createTask({ title: 'ab' }),
    (error) => {
      assert.ok(error instanceof ValidationError);
      assert.ok(error.fieldErrors.title);
      return true;
    },
  );

  assert.equal(repository.rows().length, 0);
});

test('atualiza uma tarefa existente preservando id e createdAt', async () => {
  const repository = createFakeRepository();
  const service = createService(repository);

  const created = await service.createTask({ title: 'Tarefa original', project: 'App' });
  const updated = await service.updateTask(created.id, {
    title: 'Tarefa editada',
    project: 'App',
    priority: 'low',
    status: 'done',
  });

  assert.equal(updated.id, created.id);
  assert.equal(updated.createdAt, created.createdAt);
  assert.equal(updated.title, 'Tarefa editada');
  assert.equal(updated.status, 'done');
  assert.notEqual(updated.updatedAt, created.updatedAt);

  const listed = await service.listTasks();
  assert.equal(listed.length, 1);
  assert.equal(listed[0].title, 'Tarefa editada');
});

test('editar tarefa inexistente devolve NotFoundError', async () => {
  const service = createService(createFakeRepository());

  await assert.rejects(
    () => service.updateTask('inexistente', { title: 'Qualquer coisa' }),
    NotFoundError,
  );
});

test('exclui a tarefa e remove-a da listagem', async () => {
  const repository = createFakeRepository();
  const service = createService(repository);

  const created = await service.createTask({ title: 'Remover depois' });
  await service.deleteTask(created.id);

  assert.deepEqual(await service.listTasks(), []);
  assert.equal(repository.rows().length, 0);
});

test('excluir tarefa inexistente devolve NotFoundError', async () => {
  const service = createService(createFakeRepository());

  await assert.rejects(() => service.deleteTask('inexistente'), NotFoundError);
});

test('getTask devolve a tarefa e falha quando não existe', async () => {
  const repository = createFakeRepository();
  const service = createService(repository);
  const created = await service.createTask({ title: 'Detalhável' });

  const task = await service.getTask(created.id);
  assert.equal(task.id, created.id);

  await assert.rejects(() => service.getTask('outro-id'), NotFoundError);
});
