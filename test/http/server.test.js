import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { describe } from 'node:test';
import { createCalculatorService } from '../../src/application/calculator-service.js';
import { createFileHistoryRepository } from '../../src/adapters/persistence/file-history-repository.js';
import { createAppServer } from '../../src/http/server.js';

const silentLogger = { error: () => {}, log: () => {} };

/**
 * Arranca o servidor com persistência real num ficheiro temporário.
 * @param {{ filePath?: string, directory?: string }} [options]
 */
async function startServer({ filePath, directory } = {}) {
  const temporaryDirectory = directory ?? await mkdtemp(join(tmpdir(), 'calc-http-'));
  const historyFile = filePath ?? join(temporaryDirectory, 'history.json');

  const repository = createFileHistoryRepository({ filePath: historyFile, maxEntries: 50 });
  const service = createCalculatorService({
    historyRepository: repository,
    clock: () => new Date('2024-05-01T10:00:00.000Z'),
    idGenerator: () => randomUUID(),
    logger: silentLogger,
  });
  const server = createAppServer({ service, logger: silentLogger });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    historyFile,
    directory: temporaryDirectory,
    async stop({ removeDirectory = true } = {}) {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
      if (removeDirectory) {
        await rm(temporaryDirectory, { recursive: true, force: true });
      }
    },
  };
}

async function postCalculation(baseUrl, expression) {
  return fetch(`${baseUrl}/api/calculations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ expression }),
  });
}

describe('API de histórico de cálculos', () => {
  test('POST /api/calculations cria e persiste o cálculo', async (t) => {
    const app = await startServer();
    t.after(() => app.stop());

    const response = await postCalculation(app.baseUrl, ' (2 + 3) * 4 ');
    const payload = await response.json();

    assert.equal(response.status, 201);
    assert.equal(payload.stored, true);
    assert.equal(payload.data.expression, '(2 + 3) * 4');
    assert.equal(payload.data.result, 20);
    assert.equal(payload.data.createdAt, '2024-05-01T10:00:00.000Z');
    assert.match(payload.data.id, /^[0-9a-f-]{36}$/);
    assert.equal(response.headers.get('location'), `/api/calculations/${payload.data.id}`);

    const listResponse = await fetch(`${app.baseUrl}/api/calculations`);
    const listPayload = await listResponse.json();

    assert.equal(listResponse.status, 200);
    assert.equal(listPayload.meta.total, 1);
    assert.equal(listPayload.data[0].id, payload.data.id);
  });

  test('POST responde 422 a expressão inválida e a divisão por zero', async (t) => {
    const app = await startServer();
    t.after(() => app.stop());

    const invalid = await postCalculation(app.baseUrl, '1+');
    assert.equal(invalid.status, 422);
    assert.deepEqual((await invalid.json()).error.code, 'INVALID_EXPRESSION');

    const division = await postCalculation(app.baseUrl, '1/0');
    assert.equal(division.status, 422);
    assert.deepEqual((await division.json()).error.code, 'DIVISION_BY_ZERO');
  });

  test('POST responde 400 a corpo inválido', async (t) => {
    const app = await startServer();
    t.after(() => app.stop());

    const malformed = await fetch(`${app.baseUrl}/api/calculations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ nao é json',
    });
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).error.code, 'VALIDATION_ERROR');

    const missingField = await fetch(`${app.baseUrl}/api/calculations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(missingField.status, 400);

    const wrongType = await postCalculation(app.baseUrl, 42);
    assert.equal(wrongType.status, 400);
  });

  test('GET lista o histórico do mais recente para o mais antigo com paginação', async (t) => {
    const app = await startServer();
    t.after(() => app.stop());

    await postCalculation(app.baseUrl, '1+1');
    await postCalculation(app.baseUrl, '2+2');
    await postCalculation(app.baseUrl, '3+3');

    const firstPage = await (await fetch(`${app.baseUrl}/api/calculations?limit=2`)).json();
    assert.deepEqual(firstPage.data.map((item) => item.expression), ['3+3', '2+2']);
    assert.deepEqual(firstPage.meta, { total: 3, limit: 2, offset: 0 });

    const secondPage = await (await fetch(`${app.baseUrl}/api/calculations?limit=2&offset=2`)).json();
    assert.deepEqual(secondPage.data.map((item) => item.expression), ['1+1']);
  });

  test('GET com paginação inválida responde 400', async (t) => {
    const app = await startServer();
    t.after(() => app.stop());

    const response = await fetch(`${app.baseUrl}/api/calculations?limit=0`);

    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'VALIDATION_ERROR');
  });

  test('GET /api/calculations/:id devolve o registo ou 404', async (t) => {
    const app = await startServer();
    t.after(() => app.stop());

    const created = await (await postCalculation(app.baseUrl, '7*6')).json();

    const found = await fetch(`${app.baseUrl}/api/calculations/${created.data.id}`);
    assert.equal(found.status, 200);
    assert.equal((await found.json()).data.result, 42);

    const missing = await fetch(`${app.baseUrl}/api/calculations/nao-existe`);
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).error.code, 'NOT_FOUND');
  });

  test('DELETE limpa o histórico', async (t) => {
    const app = await startServer();
    t.after(() => app.stop());

    await postCalculation(app.baseUrl, '1+1');
    await postCalculation(app.baseUrl, '2+2');

    const response = await fetch(`${app.baseUrl}/api/calculations`, { method: 'DELETE' });
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { removed: 2 });

    const list = await (await fetch(`${app.baseUrl}/api/calculations`)).json();
    assert.equal(list.meta.total, 0);
    assert.deepEqual(list.data, []);
  });

  test('métodos não suportados respondem 405 com cabeçalho Allow', async (t) => {
    const app = await startServer();
    t.after(() => app.stop());

    const response = await fetch(`${app.baseUrl}/api/calculations`, { method: 'PUT' });

    assert.equal(response.status, 405);
    assert.equal(response.headers.get('allow'), 'GET, POST, DELETE');
    assert.equal((await response.json()).error.code, 'METHOD_NOT_ALLOWED');
  });

  test('serve a interface e o health check', async (t) => {
    const app = await startServer();
    t.after(() => app.stop());

    const page = await fetch(`${app.baseUrl}/`);
    const html = await page.text();
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type') ?? '', /text\/html/);
    assert.match(html, /id="calculator-form"/);
    assert.match(html, /id="history"/);

    const health = await fetch(`${app.baseUrl}/health`);
    assert.deepEqual(await health.json(), { status: 'ok' });

    const traversal = await fetch(`${app.baseUrl}/../package.json`);
    assert.equal(traversal.status, 404);
  });

  test('o histórico persiste entre reinícios do servidor', async (t) => {
    const directory = await mkdtemp(join(tmpdir(), 'calc-restart-'));
    t.after(async () => {
      await rm(directory, { recursive: true, force: true });
    });
    const historyFile = join(directory, 'history.json');

    const first = await startServer({ filePath: historyFile, directory });
    await postCalculation(first.baseUrl, '10/4');
    await first.stop({ removeDirectory: false });

    const second = await startServer({ filePath: historyFile, directory });
    t.after(() => second.stop({ removeDirectory: false }));

    const list = await (await fetch(`${second.baseUrl}/api/calculations`)).json();

    assert.equal(list.meta.total, 1);
    assert.equal(list.data[0].expression, '10/4');
    assert.equal(list.data[0].result, 2.5);
  });
});
