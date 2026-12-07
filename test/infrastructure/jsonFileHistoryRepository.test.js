import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JsonFileHistoryRepository } from '../../src/infrastructure/persistence/jsonFileHistoryRepository.js';

function record({ id, userId = 'user-1', createdAt = '2024-05-01T10:00:00.000Z' }) {
  return {
    id,
    userId,
    expression: '1 + 1',
    result: 2,
    createdAt,
  };
}

test('persiste cálculos e sobrevive a um novo adapter (round-trip)', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'calc-history-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const filePath = join(directory, 'nested', 'history.json');

  const repository = new JsonFileHistoryRepository({ filePath });
  await repository.save(record({ id: 'calc-1', createdAt: '2024-05-01T10:00:00.000Z' }));
  await repository.save(record({ id: 'calc-2', createdAt: '2024-05-01T11:00:00.000Z' }));

  const reloaded = new JsonFileHistoryRepository({ filePath });
  const { items, total } = await reloaded.listByUser('user-1', { limit: 10, offset: 0 });

  assert.equal(total, 2);
  assert.deepEqual(
    items.map((item) => item.id),
    ['calc-2', 'calc-1'],
  );
  assert.equal(JSON.parse(await readFile(filePath, 'utf8')).length, 2);
});

test('devolve página vazia quando o ficheiro ainda não existe', async () => {
  const repository = new JsonFileHistoryRepository({
    filePath: join(tmpdir(), `calc-history-inexistente-${Date.now()}`, 'history.json'),
  });

  assert.deepEqual(await repository.listByUser('user-1', { limit: 10, offset: 0 }), {
    items: [],
    total: 0,
  });
});

test('isola o histórico por utilizador e pagina resultados', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'calc-history-'));
  const repository = new JsonFileHistoryRepository({ filePath: join(directory, 'history.json') });

  try {
    await repository.save(record({ id: 'calc-1', createdAt: '2024-05-01T10:00:00.000Z' }));
    await repository.save(record({ id: 'calc-2', createdAt: '2024-05-01T11:00:00.000Z' }));
    await repository.save(record({ id: 'calc-3', userId: 'user-2' }));

    const firstPage = await repository.listByUser('user-1', { limit: 1, offset: 0 });
    assert.equal(firstPage.total, 2);
    assert.deepEqual(
      firstPage.items.map((item) => item.id),
      ['calc-2'],
    );

    const secondPage = await repository.listByUser('user-1', { limit: 1, offset: 1 });
    assert.deepEqual(
      secondPage.items.map((item) => item.id),
      ['calc-1'],
    );

    const otherUser = await repository.listByUser('user-2', { limit: 10, offset: 0 });
    assert.equal(otherUser.total, 1);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('não perde escritas concorrentes', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'calc-history-'));
  const repository = new JsonFileHistoryRepository({ filePath: join(directory, 'history.json') });

  try {
    await Promise.all(
      Array.from({ length: 20 }, (_, index) =>
        repository.save(record({ id: `calc-${index}` })),
      ),
    );

    const { total } = await repository.listByUser('user-1', { limit: 50, offset: 0 });
    assert.equal(total, 20);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
