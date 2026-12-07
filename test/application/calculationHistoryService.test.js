import test from 'node:test';
import assert from 'node:assert/strict';
import { CalculationHistoryService } from '../../src/application/calculationHistoryService.js';
import { InMemoryHistoryRepository } from '../../src/infrastructure/persistence/inMemoryHistoryRepository.js';
import { ValidationError } from '../../src/domain/errors.js';

const FIXED_DATE = new Date('2024-05-01T10:00:00.000Z');

function createService(overrides = {}) {
  return new CalculationHistoryService({
    repository: new InMemoryHistoryRepository(),
    clock: () => FIXED_DATE,
    generateId: () => 'calc-fixed',
    ...overrides,
  });
}

test('guarda o cálculo com expressão, resultado e timestamp', async () => {
  const repository = new InMemoryHistoryRepository();
  const service = createService({ repository, generateId: () => 'calc-42' });

  const saved = await service.recordCalculation({ userId: 'user-1', expression: ' 2 * 21 ' });

  assert.deepEqual(saved, {
    id: 'calc-42',
    userId: 'user-1',
    expression: '2 * 21',
    result: 42,
    createdAt: FIXED_DATE.toISOString(),
  });

  const { items, total } = await repository.listByUser('user-1', { limit: 10, offset: 0 });
  assert.equal(total, 1);
  assert.deepEqual(items, [saved]);
});

test('não guarda cálculos inválidos', async () => {
  const repository = new InMemoryHistoryRepository();
  const service = createService({ repository });

  await assert.rejects(
    () => service.recordCalculation({ userId: 'user-1', expression: '1 / 0' }),
    { code: 'division_by_zero' },
  );

  const { total } = await repository.listByUser('user-1', { limit: 10, offset: 0 });
  assert.equal(total, 0);
});

test('exige um utilizador válido', async () => {
  const service = createService();

  await assert.rejects(
    () => service.recordCalculation({ userId: '   ', expression: '1 + 1' }),
    { code: 'invalid_user_id' },
  );
  await assert.rejects(() => service.listHistory({ userId: '' }), { code: 'invalid_user_id' });
});

test('lista o histórico paginado do mais recente para o mais antigo', async () => {
  let counter = 0;
  const repository = new InMemoryHistoryRepository();
  const service = createService({
    repository,
    clock: () => new Date(Date.parse('2024-05-01T10:00:00.000Z') + counter * 1000),
    generateId: () => `calc-${++counter}`,
  });

  await service.recordCalculation({ userId: 'user-1', expression: '1 + 1' });
  await service.recordCalculation({ userId: 'user-1', expression: '2 + 2' });
  await service.recordCalculation({ userId: 'user-1', expression: '3 + 3' });
  await service.recordCalculation({ userId: 'user-2', expression: '9 + 9' });

  const firstPage = await service.listHistory({ userId: 'user-1', limit: 2, offset: 0 });
  assert.equal(firstPage.total, 3);
  assert.equal(firstPage.items.length, 2);
  assert.deepEqual(
    firstPage.items.map((item) => item.expression),
    ['3 + 3', '2 + 2'],
  );

  const secondPage = await service.listHistory({ userId: 'user-1', limit: 2, offset: 2 });
  assert.equal(secondPage.items.length, 1);
  assert.equal(secondPage.items[0].expression, '1 + 1');
});

test('valida os limites de paginação', async () => {
  const service = createService();

  await assert.rejects(() => service.listHistory({ userId: 'user-1', limit: 0 }), {
    code: 'invalid_limit',
  });
  await assert.rejects(() => service.listHistory({ userId: 'user-1', limit: 101 }), {
    code: 'invalid_limit',
  });
  await assert.rejects(() => service.listHistory({ userId: 'user-1', offset: -1 }), {
    code: 'invalid_offset',
  });
  await assert.rejects(() => service.listHistory({ userId: 'user-1', limit: 1.5 }), {
    code: 'invalid_limit',
  });
});

test('rejeita repositórios que não cumprem a porta', () => {
  assert.throws(() => new CalculationHistoryService({ repository: {} }), TypeError);
  assert.throws(() => new CalculationHistoryService({ repository: null }), TypeError);
});

test('propaga erros de validação com instâncias de ValidationError', async () => {
  const service = createService();

  await assert.rejects(
    () => service.recordCalculation({ userId: 'user-1', expression: '2 ^ 3' }),
    (error) => {
      assert.ok(error instanceof ValidationError);
      assert.equal(error.status, 422);
      return true;
    },
  );
});
