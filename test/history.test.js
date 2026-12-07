import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CalculationHistoryService,
  InMemoryHistoryRepository,
  NotFoundError,
  ValidationError,
} from '../src/index.js';

/**
 * Harness determinístico: relógio controlado e ids sequenciais.
 *
 * @param {{ start?: string }} [options]
 */
function createHarness({ start = '2024-01-01T00:00:00.000Z' } = {}) {
  const clock = {
    current: new Date(start),
    advance(ms) {
      this.current = new Date(this.current.getTime() + ms);
      return this.current;
    },
  };

  const repository = new InMemoryHistoryRepository();
  let sequence = 0;
  const service = new CalculationHistoryService({
    repository,
    now: () => clock.current,
    generateId: () => `calc-${++sequence}`,
  });

  /** Guarda três cálculos em dias distintos. */
  async function seedThreeDays() {
    const entries = [];
    entries.push(await service.record({ expression: '1 + 1', result: 2 }));
    clock.advance(24 * 60 * 60 * 1000);
    entries.push(await service.record({ expression: '10 / 4', result: 2.5 }));
    clock.advance(24 * 60 * 60 * 1000);
    entries.push(await service.record({ expression: '3 * 3', result: 9 }));
    return entries;
  }

  return { service, repository, clock, seedThreeDays };
}

test('guarda o cálculo no histórico quando o utilizador o efetua', async () => {
  const { service, clock } = createHarness();

  const entry = await service.record({ expression: '  2 + 3 ', result: 5 });
  clock.advance(1_000);
  await service.record({ expression: '7 - 1', result: 6 });

  assert.deepEqual(entry, {
    id: 'calc-1',
    expression: '2 + 3',
    result: '5',
    createdAt: '2024-01-01T00:00:00.000Z',
  });

  const history = await service.list();
  assert.equal(history.length, 2);
  assert.deepEqual(
    history.map((item) => item.expression),
    ['2 + 3', '7 - 1'],
  );
});

test('rejeita cálculos sem expressão ou com resultado não finito', async () => {
  const { service } = createHarness();

  await assert.rejects(
    () => service.record({ expression: '   ', result: 1 }),
    (error) => error instanceof ValidationError && error.field === 'expression',
  );
  await assert.rejects(
    () => service.record({ expression: '1 / 0', result: Number.POSITIVE_INFINITY }),
    (error) => error instanceof ValidationError && error.field === 'result',
  );
  assert.deepEqual(await service.list(), []);
});

test('apaga um cálculo antigo a pedido do utilizador e devolve a entrada removida', async () => {
  const { service, seedThreeDays } = createHarness();
  const [first, second] = await seedThreeDays();

  const removed = await service.delete(second.id);

  assert.deepEqual(removed, second);
  const history = await service.list();
  assert.deepEqual(
    history.map((item) => item.id),
    [first.id, 'calc-3'],
  );
  await assert.rejects(
    () => service.getById(second.id),
    (error) => error instanceof NotFoundError && error.code === 'HISTORY_ENTRY_NOT_FOUND',
  );
});

test('apagar um cálculo não altera os restantes nem a ordem cronológica', async () => {
  const { service, seedThreeDays } = createHarness();
  const [first, second, third] = await seedThreeDays();

  await service.delete(first.id);

  const history = await service.list();
  assert.deepEqual(history, [second, third]);
});

test('apagar o cálculo mais recente mantém o histórico anterior intacto', async () => {
  const { service, seedThreeDays } = createHarness();
  const [first, second, third] = await seedThreeDays();

  await service.delete(third.id);

  assert.deepEqual(await service.list(), [first, second]);
});

test('apagar um cálculo inexistente falha com erro de domínio estável', async () => {
  const { service, seedThreeDays } = createHarness();
  await seedThreeDays();

  await assert.rejects(
    () => service.delete('calc-inexistente'),
    (error) => {
      assert.ok(error instanceof NotFoundError);
      assert.equal(error.code, 'HISTORY_ENTRY_NOT_FOUND');
      assert.equal(error.id, 'calc-inexistente');
      return true;
    },
  );

  assert.equal((await service.list()).length, 3);
});

test('apagar com id inválido falha antes de tocar na persistência', async () => {
  const { service, seedThreeDays } = createHarness();
  await seedThreeDays();

  for (const invalidId of ['', '   ', null, undefined, 42]) {
    await assert.rejects(
      () => service.delete(invalidId),
      (error) => error instanceof ValidationError && error.field === 'id',
    );
  }

  assert.equal((await service.list()).length, 3);
});

test('deleteMany remove apenas os cálculos pedidos e ignora ids inexistentes', async () => {
  const { service, seedThreeDays } = createHarness();
  const [first, second, third] = await seedThreeDays();

  const result = await service.deleteMany([first.id, third.id, first.id, 'calc-fantasma']);

  assert.equal(result.removedCount, 2);
  assert.deepEqual(
    result.removed.map((item) => item.id),
    [first.id, third.id],
  );
  assert.deepEqual(result.missingIds, ['calc-fantasma']);

  const remaining = await service.list();
  assert.deepEqual(remaining, [second]);
});

test('deleteMany exige uma lista de identificadores', async () => {
  const { service } = createHarness();

  await assert.rejects(
    () => service.deleteMany('calc-1'),
    (error) => error instanceof ValidationError && error.field === 'ids',
  );
});

test('deleteOlderThan remove os cálculos antigos e preserva os recentes', async () => {
  const { service, seedThreeDays } = createHarness();
  const [first, second, third] = await seedThreeDays();

  // Cutoff = instante do segundo cálculo: apenas o primeiro é estritamente anterior.
  const result = await service.deleteOlderThan(second.createdAt);

  assert.equal(result.removedCount, 1);
  assert.deepEqual(
    result.removed.map((item) => item.id),
    [first.id],
  );
  assert.equal(result.remaining, 2);
  assert.deepEqual(await service.list(), [second, third]);
});

test('deleteOlderThan remove tudo o que é anterior a um corte futuro', async () => {
  const { service, seedThreeDays } = createHarness();
  await seedThreeDays();

  const result = await service.deleteOlderThan(new Date('2030-01-01T00:00:00.000Z'));

  assert.equal(result.removedCount, 3);
  assert.equal(result.remaining, 0);
  assert.deepEqual(await service.list(), []);
});

test('deleteOlderThan é idempotente e não falha em histórico vazio', async () => {
  const { service, seedThreeDays } = createHarness();
  const [first] = await seedThreeDays();

  const firstRun = await service.deleteOlderThan(first.createdAt);
  const secondRun = await service.deleteOlderThan(first.createdAt);
  const emptyRun = await service.clear();

  assert.equal(firstRun.removedCount, 0);
  assert.equal(secondRun.removedCount, 0);
  assert.equal(secondRun.remaining, 3);
  assert.equal(emptyRun.removedCount, 3);
  assert.equal((await service.clear()).removedCount, 0);
});

test('deleteOlderThan rejeita datas de corte inválidas', async () => {
  const { service, seedThreeDays } = createHarness();
  await seedThreeDays();

  for (const invalidCutoff of [undefined, null, '', 'não-é-data']) {
    await assert.rejects(
      () => service.deleteOlderThan(invalidCutoff),
      (error) => error instanceof ValidationError && error.field === 'cutoff',
    );
  }

  assert.equal((await service.list()).length, 3);
});

test('pedidos concorrentes para apagar o mesmo cálculo: um sucesso e um 404', async () => {
  const { service, seedThreeDays } = createHarness();
  const [first] = await seedThreeDays();

  const results = await Promise.allSettled([service.delete(first.id), service.delete(first.id)]);

  const fulfilled = results.filter((item) => item.status === 'fulfilled');
  const rejected = results.filter((item) => item.status === 'rejected');

  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.equal(/** @type {PromiseRejectedResult} */ (rejected[0]).reason.code, 'HISTORY_ENTRY_NOT_FOUND');
  assert.equal((await service.list()).length, 2);
});

test('o histórico de uma instância não é partilhado com outra', async () => {
  const firstHarness = createHarness();
  const secondHarness = createHarness();

  const entry = await firstHarness.service.record({ expression: '1 + 1', result: 2 });
  await firstHarness.service.delete(entry.id);

  assert.deepEqual(await firstHarness.service.list(), []);
  assert.deepEqual(await secondHarness.service.list(), []);
});
