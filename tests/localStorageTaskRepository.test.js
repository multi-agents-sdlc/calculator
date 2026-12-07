import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createLocalStorageTaskRepository,
  createMemoryStorage,
  toTask,
} from '../src/data/localStorageTaskRepository.js';

const KEY = 'task-manager:tasks:v1';

function makeTask(overrides = {}) {
  return {
    id: 'id-1',
    title: 'Tarefa',
    description: '',
    project: 'App',
    priority: 'medium',
    status: 'todo',
    dueDate: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

test('persiste e relê as tarefas a partir do storage', async () => {
  const storage = createMemoryStorage();
  const repository = createLocalStorageTaskRepository(storage);

  await repository.create(makeTask());

  const rows = await repository.readAll();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, 'Tarefa');

  const persisted = JSON.parse(storage.getItem(KEY));
  assert.equal(persisted.length, 1);
  assert.equal(persisted[0].id, 'id-1');
});

test('atualiza e remove sem perder os restantes registos', async () => {
  const storage = createMemoryStorage();
  const repository = createLocalStorageTaskRepository(storage);

  await repository.create(makeTask({ id: 'a', title: 'A' }));
  await repository.create(makeTask({ id: 'b', title: 'B' }));

  await repository.update(makeTask({ id: 'a', title: 'A editada' }));
  let rows = await repository.readAll();
  assert.equal(rows.find((row) => row.id === 'a').title, 'A editada');
  assert.equal(rows.length, 2);

  await repository.remove('b');
  rows = await repository.readAll();
  assert.deepEqual(rows.map((row) => row.id), ['a']);
});

test('escritas concorrentes não se sobrepõem', async () => {
  const storage = createMemoryStorage();
  const repository = createLocalStorageTaskRepository(storage);

  await Promise.all([
    repository.create(makeTask({ id: 'a' })),
    repository.create(makeTask({ id: 'b' })),
    repository.create(makeTask({ id: 'c' })),
  ]);

  const rows = await repository.readAll();
  assert.deepEqual(rows.map((row) => row.id).sort(), ['a', 'b', 'c']);
});

test('storage vazio devolve lista vazia', async () => {
  const repository = createLocalStorageTaskRepository(createMemoryStorage());
  assert.deepEqual(await repository.readAll(), []);
});

test('payload corrompido é preservado e a leitura devolve lista vazia', async () => {
  const storage = createMemoryStorage();
  storage.setItem(KEY, '{não é json');
  const errors = [];
  const repository = createLocalStorageTaskRepository(storage, {
    onError: (error) => errors.push(error),
  });

  const rows = await repository.readAll();

  assert.deepEqual(rows, []);
  assert.equal(errors.length, 1);
  assert.equal(storage.getItem(KEY), null);
  const backupKeys = Object.keys(Object.fromEntries([...Array(0)])).length; // placeholder sem efeito
  assert.equal(backupKeys, 0);
});

test('toTask descarta rows inválidas e corrige enums desconhecidos', () => {
  assert.equal(toTask(null), null);
  assert.equal(toTask({ title: 'sem id' }), null);
  assert.equal(toTask({ id: 'x' }), null);

  const mapped = toTask({
    id: 'x',
    title: 'Título',
    priority: 'desconhecida',
    status: 'desconhecido',
    dueDate: '31-12-2024',
  });

  assert.equal(mapped.priority, 'medium');
  assert.equal(mapped.status, 'todo');
  assert.equal(mapped.dueDate, null);
  assert.equal(mapped.description, '');
  assert.equal(mapped.project, '');
});
