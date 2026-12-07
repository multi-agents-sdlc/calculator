import test from 'node:test';
import assert from 'node:assert/strict';

import {
  PRIORITY,
  STATUS,
  ValidationError,
  compareTasks,
  createTaskRecord,
  isValidIsoDate,
  validateTaskInput,
} from '../src/domain/task.js';

test('valida e normaliza uma entrada completa', () => {
  const fields = validateTaskInput({
    title: '  Corrigir login  ',
    description: '  Ajustar mensagem de erro.  ',
    project: ' Portal ',
    priority: PRIORITY.HIGH,
    status: STATUS.IN_PROGRESS,
    dueDate: '2024-06-30',
  });

  assert.deepEqual({ ...fields }, {
    title: 'Corrigir login',
    description: 'Ajustar mensagem de erro.',
    project: 'Portal',
    priority: PRIORITY.HIGH,
    status: STATUS.IN_PROGRESS,
    dueDate: '2024-06-30',
  });
});

test('aplica prioridade e estado predefinidos e prazo nulo', () => {
  const fields = validateTaskInput({ title: 'Documentar API' });

  assert.equal(fields.priority, PRIORITY.MEDIUM);
  assert.equal(fields.status, STATUS.TODO);
  assert.equal(fields.dueDate, null);
  assert.equal(fields.project, '');
});

test('rejeita título ausente, curto e demasiado longo', () => {
  for (const title of ['', '   ', 'ab', 'x'.repeat(121)]) {
    assert.throws(
      () => validateTaskInput({ title }),
      (error) => {
        assert.ok(error instanceof ValidationError);
        assert.ok(error.fieldErrors.title);
        return true;
      },
    );
  }
});

test('rejeita prioridade, estado e data inválidos com erros por campo', () => {
  assert.throws(
    () =>
      validateTaskInput({
        title: 'Tarefa válida',
        priority: 'urgente',
        status: 'arquivada',
        dueDate: '2024-02-31',
      }),
    (error) => {
      assert.ok(error instanceof ValidationError);
      assert.deepEqual(Object.keys(error.fieldErrors).sort(), [
        'dueDate',
        'priority',
        'status',
      ]);
      return true;
    },
  );
});

test('isValidIsoDate aceita datas reais e rejeita formatos ou dias inexistentes', () => {
  assert.equal(isValidIsoDate('2024-02-29'), true);
  assert.equal(isValidIsoDate('2023-02-29'), false);
  assert.equal(isValidIsoDate('2024-13-01'), false);
  assert.equal(isValidIsoDate('30/06/2024'), false);
  assert.equal(isValidIsoDate(''), false);
  assert.equal(isValidIsoDate(null), false);
});

test('createTaskRecord preserva identidade e imutabilidade', () => {
  const fields = validateTaskInput({ title: 'Criar tarefa' });
  const record = createTaskRecord(fields, { id: 'id-1', timestamp: '2024-01-01T10:00:00.000Z' });

  assert.equal(record.id, 'id-1');
  assert.equal(record.createdAt, '2024-01-01T10:00:00.000Z');
  assert.equal(record.updatedAt, '2024-01-01T10:00:00.000Z');
  assert.throws(() => {
    record.title = 'mutado';
  }, TypeError);
});

test('compareTasks ordena por estado, prioridade, prazo e título', () => {
  const base = {
    description: '',
    project: '',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  };
  const tasks = [
    { ...base, id: 'done', title: 'Concluída', status: STATUS.DONE, priority: PRIORITY.HIGH, dueDate: null },
    { ...base, id: 'todo-low', title: 'Baixa', status: STATUS.TODO, priority: PRIORITY.LOW, dueDate: '2024-05-01' },
    { ...base, id: 'progress', title: 'Em progresso', status: STATUS.IN_PROGRESS, priority: PRIORITY.MEDIUM, dueDate: null },
    { ...base, id: 'todo-high', title: 'Alta', status: STATUS.TODO, priority: PRIORITY.HIGH, dueDate: '2024-04-01' },
  ];

  const sorted = [...tasks].sort(compareTasks).map((task) => task.id);

  assert.deepEqual(sorted, ['progress', 'todo-high', 'todo-low', 'done']);
});
