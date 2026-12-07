import test, { after, before, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createIncrementingClock, startTestServer } from '../helpers/server.js';

const FIXED_CLOCK = () => new Date('2024-05-01T10:00:00.000Z');

describe('API de cálculos', () => {
  /** @type {Awaited<ReturnType<typeof startTestServer>>} */
  let app;

  before(async () => {
    app = await startTestServer({ clock: FIXED_CLOCK });
  });

  after(async () => {
    await app.close();
  });

  const post = (body, headers = {}) =>
    fetch(`${app.baseUrl}/api/calculations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });

  test('POST /api/calculations persiste o cálculo com timestamp', async () => {
    const response = await post({ expression: '6 * 7' }, { 'X-User-Id': 'alice' });

    assert.equal(response.status, 201);
    assert.match(response.headers.get('location') ?? '', /^\/api\/calculations\/.+/);

    const calculation = await response.json();
    assert.equal(calculation.userId, 'alice');
    assert.equal(calculation.expression, '6 * 7');
    assert.equal(calculation.result, 42);
    assert.equal(calculation.createdAt, FIXED_CLOCK().toISOString());
    assert.equal(typeof calculation.id, 'string');
  });

  test('GET /api/calculations devolve o histórico do utilizador', async () => {
    await post({ expression: '1 + 1' }, { 'X-User-Id': 'bob' });

    const response = await fetch(`${app.baseUrl}/api/calculations?limit=10&offset=0`, {
      headers: { 'X-User-Id': 'bob' },
    });

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'application/json; charset=utf-8');

    const payload = await response.json();
    assert.equal(payload.total, 1);
    assert.equal(payload.limit, 10);
    assert.equal(payload.offset, 0);
    assert.equal(payload.items.length, 1);
    assert.equal(payload.items[0].expression, '1 + 1');
    assert.equal(payload.items[0].result, 2);
    assert.equal(payload.items[0].createdAt, FIXED_CLOCK().toISOString());
  });

  test('o histórico é isolado por utilizador', async () => {
    await post({ expression: '3 * 3' }, { 'X-User-Id': 'carol' });

    const otherUserResponse = await fetch(`${app.baseUrl}/api/calculations`, {
      headers: { 'X-User-Id': 'dave' },
    });
    const payload = await otherUserResponse.json();

    assert.equal(payload.total, 0);
    assert.deepEqual(payload.items, []);
  });

  test('devolve 422 para expressões inválidas e não guarda nada', async () => {
    const response = await post({ expression: '2 ^ 8' }, { 'X-User-Id': 'erin' });
    assert.equal(response.status, 422);
    assert.deepEqual(await response.json(), {
      error: {
        code: 'unsupported_character',
        message: 'Caractere não suportado: "^".',
      },
    });

    const history = await fetch(`${app.baseUrl}/api/calculations`, {
      headers: { 'X-User-Id': 'erin' },
    });
    assert.equal((await history.json()).total, 0);
  });

  test('devolve 422 para divisão por zero', async () => {
    const response = await post({ expression: '1 / 0' }, { 'X-User-Id': 'frank' });
    assert.equal(response.status, 422);
    assert.equal((await response.json()).error.code, 'division_by_zero');
  });

  test('devolve 422 quando a expressão não é enviada', async () => {
    const response = await post({ process: '1 + 1' }, { 'X-User-Id': 'gina' });
    assert.equal(response.status, 422);
    assert.equal((await response.json()).error.code, 'expression_required');
  });

  test('devolve 400 para JSON inválido', async () => {
    const response = await fetch(`${app.baseUrl}/api/calculations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-User-Id': 'hugo' },
      body: '{ not json',
    });

    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'invalid_json');
  });

  test('devolve 400 para identificador de utilizador inválido', async () => {
    const response = await fetch(`${app.baseUrl}/api/calculations`, {
      headers: { 'X-User-Id': 'invalid user!' },
    });

    assert.equal(response.status, 400);
    assert.equal((await response.json()).error.code, 'invalid_user_id');
  });

  test('devolve 422 para paginação inválida', async () => {
    const negative = await fetch(`${app.baseUrl}/api/calculations?limit=0`);
    assert.equal(negative.status, 422);
    assert.equal((await negative.json()).error.code, 'invalid_limit');

    const nonNumeric = await fetch(`${app.baseUrl}/api/calculations?offset=abc`);
    assert.equal(nonNumeric.status, 422);
    assert.equal((await nonNumeric.json()).error.code, 'invalid_offset');
  });

  test('devolve 404 para rota inexistente e método não suportado', async () => {
    const unknownRoute = await fetch(`${app.baseUrl}/api/desconhecida`);
    assert.equal(unknownRoute.status, 404);
    assert.equal((await unknownRoute.json()).error.code, 'route_not_found');

    const wrongMethod = await fetch(`${app.baseUrl}/api/calculations`, { method: 'DELETE' });
    assert.equal(wrongMethod.status, 404);
    assert.equal((await wrongMethod.json()).error.code, 'method_not_allowed');
  });

  test('serve o frontend estático', async () => {
    const response = await fetch(`${app.baseUrl}/`);

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.match(await response.text(), /Calculadora/);
  });

  test('não permite traversal de caminhos', async () => {
    const response = await fetch(`${app.baseUrl}/../package.json`);
    assert.equal(response.status, 404);
  });
});

describe('API de cálculos com paginação', () => {
  test('ordena do mais recente para o mais antigo e respeita limit/offset', async () => {
    const app = await startTestServer({ clock: createIncrementingClock() });

    try {
      const headers = { 'Content-Type': 'application/json', 'X-User-Id': 'pagination-user' };

      for (const expression of ['1 + 1', '2 + 2', '3 + 3']) {
        const created = await fetch(`${app.baseUrl}/api/calculations`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ expression }),
        });
        assert.equal(created.status, 201);
      }

      const response = await fetch(`${app.baseUrl}/api/calculations?limit=2&offset=0`, {
        headers: { 'X-User-Id': 'pagination-user' },
      });
      const payload = await response.json();

      assert.equal(payload.total, 3);
      assert.equal(payload.items.length, 2);
      assert.deepEqual(
        payload.items.map((item) => item.expression),
        ['3 + 3', '2 + 2'],
      );

      const lastPage = await fetch(`${app.baseUrl}/api/calculations?limit=2&offset=2`, {
        headers: { 'X-User-Id': 'pagination-user' },
      });
      const lastPagePayload = await lastPage.json();

      assert.equal(lastPagePayload.items.length, 1);
      assert.equal(lastPagePayload.items[0].expression, '1 + 1');
    } finally {
      await app.close();
    }
  });
});
