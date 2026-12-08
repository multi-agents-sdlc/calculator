import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { describe } from 'node:test';
import { createFileHistoryRepository } from '../../src/adapters/persistence/file-history-repository.js';
import { HistoryStorageError, ValidationError } from '../../src/domain/errors.js';

/**
 * @param {number} index
 * @returns {import('../../src/domain/calculation.js').Calculation}
 */
function makeCalculation(index) {
  return {
    id: `calc-${index}`,
    expression: `1+${index}`,
    result: 1 + index,
    createdAt: new Date(Date.UTC(2024, 4, 1, 10, index)).toISOString(),
  };
}

async function createTemporaryFile(t) {
  const directory = await mkdtemp(join(tmpdir(), 'calc-history-'));
  t.after(async () => {
    await rm(directory, { recursive: true, force: true });
  });
  return join(directory, 'nested', 'history.json');
}

describe('fileHistoryRepository', () => {
  test('persiste os registos sobrevivendo a uma nova instância', async (t) => {
    const filePath = await createTemporaryFile(t);
    const repository = createFileHistoryRepository({ filePath });

    await repository.append(makeCalculation(1));
    await repository.append(makeCalculation(2));

    const reloaded = createFileHistoryRepository({ filePath });
    const page = await reloaded.list({ limit: 10, offset: 0 });

    assert.equal(page.total, 2);
    assert.deepEqual(page.items.map((item) => item.id), ['calc-2', 'calc-1']);
  });

  test('devolve uma lista vazia quando o ficheiro ainda não existe', async (t) => {
    const filePath = await createTemporaryFile(t);
    const repository = createFileHistoryRepository({ filePath });

    assert.deepEqual(await repository.list({ limit: 10, offset: 0 }), { items: [], total: 0 });
    assert.equal(await repository.findById('calc-1'), null);
    assert.equal(await repository.clear(), 0);
  });

  test('pagina os resultados mantendo o total', async (t) => {
    const filePath = await createTemporaryFile(t);
    const repository = createFileHistoryRepository({ filePath });

    for (let index = 1; index <= 5; index += 1) {
      await repository.append(makeCalculation(index));
    }

    const firstPage = await repository.list({ limit: 2, offset: 0 });
    const lastPage = await repository.list({ limit: 2, offset: 4 });

    assert.deepEqual(firstPage.items.map((item) => item.id), ['calc-5', 'calc-4']);
    assert.deepEqual(lastPage.items.map((item) => item.id), ['calc-1']);
    assert.equal(firstPage.total, 5);
  });

  test('descarta os registos mais antigos acima do limite configurado', async (t) => {
    const filePath = await createTemporaryFile(t);
    const repository = createFileHistoryRepository({ filePath, maxEntries: 2 });

    await repository.append(makeCalculation(1));
    await repository.append(makeCalculation(2));
    await repository.append(makeCalculation(3));

    const page = await repository.list({ limit: 10, offset: 0 });

    assert.equal(page.total, 2);
    assert.deepEqual(page.items.map((item) => item.id), ['calc-3', 'calc-2']);
  });

  test('encontra um registo pelo id', async (t) => {
    const filePath = await createTemporaryFile(t);
    const repository = createFileHistoryRepository({ filePath });

    await repository.append(makeCalculation(1));

    assert.equal((await repository.findById('calc-1'))?.result, 2);
    assert.equal(await repository.findById('calc-9'), null);
  });

  test('não perde registos em escritas concorrentes', async (t) => {
    const filePath = await createTemporaryFile(t);
    const repository = createFileHistoryRepository({ filePath, maxEntries: 100 });

    await Promise.all(
      Array.from({ length: 10 }, (_, index) => repository.append(makeCalculation(index))),
    );

    const page = await repository.list({ limit: 100, offset: 0 });

    assert.equal(page.total, 10);
    assert.equal(new Set(page.items.map((item) => item.id)).size, 10);
  });

  test('limpa o histórico e persiste o estado vazio', async (t) => {
    const filePath = await createTemporaryFile(t);
    const repository = createFileHistoryRepository({ filePath });

    await repository.append(makeCalculation(1));
    await repository.append(makeCalculation(2));

    assert.equal(await repository.clear(), 2);
    assert.equal((await repository.list({ limit: 10, offset: 0 })).total, 0);

    const payload = JSON.parse(await readFile(filePath, 'utf8'));
    assert.deepEqual(payload, { version: 1, entries: [] });
  });

  test('protege o registo contra dados inválidos na escrita', async (t) => {
    const filePath = await createTemporaryFile(t);
    const repository = createFileHistoryRepository({ filePath });

    await assert.rejects(
      () => repository.append(/** @type {any} */ ({ id: 'x', expression: '1+1', result: 'dois', createdAt: 'ontem' })),
      ValidationError,
    );
  });

  test('assinala ficheiro corrompido como indisponibilidade do histórico', async (t) => {
    const filePath = await createTemporaryFile(t);
    const { mkdir } = await import('node:fs/promises');
    await mkdir(join(filePath, '..'), { recursive: true });
    await writeFile(filePath, '{ isto não é json', 'utf8');

    const repository = createFileHistoryRepository({ filePath });

    await assert.rejects(
      () => repository.list({ limit: 10, offset: 0 }),
      (error) => error instanceof HistoryStorageError && error.code === 'HISTORY_UNAVAILABLE'
        && error.status === 503,
    );
  });

  test('assinala versão de ficheiro desconhecida', async (t) => {
    const filePath = await createTemporaryFile(t);
    const { mkdir } = await import('node:fs/promises');
    await mkdir(join(filePath, '..'), { recursive: true });
    await writeFile(filePath, JSON.stringify({ version: 99, entries: [] }), 'utf8');

    const repository = createFileHistoryRepository({ filePath });

    await assert.rejects(() => repository.list({ limit: 1, offset: 0 }), HistoryStorageError);
  });

  test('assinala registos inválidos dentro do ficheiro', async (t) => {
    const filePath = await createTemporaryFile(t);
    const { mkdir } = await import('node:fs/promises');
    await mkdir(join(filePath, '..'), { recursive: true });
    await writeFile(
      filePath,
      JSON.stringify({ version: 1, entries: [{ id: 'a', expression: '1+1', result: null, createdAt: 'x' }] }),
      'utf8',
    );

    const repository = createFileHistoryRepository({ filePath });

    await assert.rejects(() => repository.list({ limit: 1, offset: 0 }), HistoryStorageError);
  });

  test('valida a configuração do adapter', () => {
    assert.throws(() => createFileHistoryRepository({}), /filePath/);
    assert.throws(() => createFileHistoryRepository({ filePath: 'x.json', maxEntries: 0 }), ValidationError);
  });
});
