import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import {
  createCalculatorService,
  DEFAULT_LIMIT,
  MAX_LIMIT,
} from '../../src/application/calculator-service.js';
import { HistoryStorageError, ValidationError } from '../../src/domain/errors.js';

/**
 * Fake determinístico da porta do histórico.
 * @param {{ failOnAppend?: boolean }} [options]
 */
function createFakeRepository({ failOnAppend = false } = {}) {
  /** @type {import('../../src/domain/calculation.js').Calculation[]} */
  const entries = [];

  return {
    entries,
    async append(calculation) {
      if (failOnAppend) {
        throw new HistoryStorageError();
      }

      entries.unshift(calculation);
      return calculation;
    },
    async list({ limit, offset }) {
      return { items: entries.slice(offset, offset + limit), total: entries.length };
    },
    async findById(id) {
      return entries.find((entry) => entry.id === id) ?? null;
    },
    async clear() {
      const removed = entries.length;
      entries.length = 0;
      return removed;
    },
  };
}

function createService(overrides = {}) {
  const repository = overrides.historyRepository ?? createFakeRepository();
  let counter = 0;

  const service = createCalculatorService({
    historyRepository: repository,
    clock: () => new Date('2024-05-01T10:00:00.000Z'),
    idGenerator: () => `calc-${++counter}`,
    logger: { error: () => {} },
    ...overrides,
  });

  return { service, repository };
}

describe('calculatorService.calculate', () => {
  test('avalia e persiste o cálculo no histórico', async () => {
    const { service, repository } = createService();

    const { calculation, stored } = await service.calculate(' 2 + 3 * 4 ');

    assert.equal(stored, true);
    assert.deepEqual({ ...calculation }, {
      id: 'calc-1',
      expression: '2 + 3 * 4',
      result: 14,
      createdAt: '2024-05-01T10:00:00.000Z',
    });
    assert.equal(repository.entries.length, 1);
  });

  test('não persiste quando a expressão é inválida', async () => {
    const { service, repository } = createService();

    await assert.rejects(() => service.calculate('1/0'), { code: 'DIVISION_BY_ZERO' });
    await assert.rejects(() => service.calculate('1+'), { code: 'INVALID_EXPRESSION' });
    assert.equal(repository.entries.length, 0);
  });

  test('devolve o resultado com stored=false quando a persistência falha', async () => {
    const errors = [];
    const { service } = createService({
      historyRepository: createFakeRepository({ failOnAppend: true }),
      logger: { error: (...args) => errors.push(args) },
    });

    const { calculation, stored } = await service.calculate('6*7');

    assert.equal(stored, false);
    assert.equal(calculation.result, 42);
    assert.equal(errors.length, 1);
    assert.equal(errors[0][1].code, 'HISTORY_UNAVAILABLE');
  });
});

describe('calculatorService.listHistory', () => {
  test('aplica os valores predefinidos de paginação', async () => {
    const { service } = createService();

    const page = await service.listHistory();

    assert.equal(page.limit, DEFAULT_LIMIT);
    assert.equal(page.offset, 0);
    assert.equal(page.total, 0);
  });

  test('aceita paginação em formato texto (query string)', async () => {
    const { service } = createService();
    await service.calculate('1+1');
    await service.calculate('2+2');

    const page = await service.listHistory({ limit: '1', offset: '1' });

    assert.equal(page.items.length, 1);
    assert.equal(page.total, 2);
    assert.equal(page.items[0].expression, '1+1');
  });

  test('rejeita paginação fora dos limites', async () => {
    const { service } = createService();

    await assert.rejects(() => service.listHistory({ limit: 0 }), ValidationError);
    await assert.rejects(() => service.listHistory({ limit: MAX_LIMIT + 1 }), ValidationError);
    await assert.rejects(() => service.listHistory({ limit: 'abc' }), ValidationError);
    await assert.rejects(() => service.listHistory({ offset: -1 }), ValidationError);
  });
});

describe('calculatorService.getHistoryEntry e clearHistory', () => {
  test('devolve o registo pelo id e null quando não existe', async () => {
    const { service } = createService();
    const { calculation } = await service.calculate('9*9');

    assert.deepEqual(await service.getHistoryEntry(calculation.id), calculation);
    assert.equal(await service.getHistoryEntry('inexistente'), null);
    await assert.rejects(() => service.getHistoryEntry('  '), ValidationError);
  });

  test('limpa o histórico e devolve a contagem removida', async () => {
    const { service } = createService();
    await service.calculate('1+1');
    await service.calculate('2+2');

    assert.deepEqual(await service.clearHistory(), { removed: 2 });
    assert.equal((await service.listHistory()).total, 0);
  });
});

test('exige um repositório que implemente a porta do histórico', () => {
  assert.throws(() => createCalculatorService({}), /historyRepository/);
  assert.throws(() => createCalculatorService({ historyRepository: {} }), /historyRepository/);
});
