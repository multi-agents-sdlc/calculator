import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { createApp } from '../src/app.js';

/**
 * Testa o formato único de erro `{ error: { code, message, details } }`
 * devolvido por todas as falhas da aplicação.
 */
async function listen(app) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

/**
 * @param {any} body corpo já parseado
 */
function assertErrorEnvelope(body) {
  assert.equal(typeof body.error, 'object');
  const { error } = body;
  assert.deepEqual(Object.keys(error).sort(), ['code', 'details', 'message']);
  assert.equal(typeof error.code, 'string');
  assert.equal(typeof error.message, 'string');
  assert.ok(error.message.length > 0);
  assert.equal(body.error.stack, undefined);
  assert.equal(body.stack, undefined);
}

describe('formato de erro', () => {
  let context;

  before(async () => {
    context = await listen(createApp());
  });

  after(async () => {
    await context.close();
  });

  it('rota inexistente devolve 404 NOT_FOUND no envelope de erro', async () => {
    const response = await fetch(`${context.baseUrl}/rota-inexistente`);

    assert.equal(response.status, 404);
    assert.match(response.headers.get('content-type') ?? '', /^application\/json/);

    const body = await response.json();
    assertErrorEnvelope(body);
    assert.equal(body.error.code, 'NOT_FOUND');
    assert.equal(body.error.details, null);
  });

  it('JSON inválido devolve 400 VALIDATION_ERROR sem expor stack trace', async () => {
    const response = await fetch(`${context.baseUrl}/rota-inexistente`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"operation": ',
    });

    assert.equal(response.status, 400);
    assert.match(response.headers.get('content-type') ?? '', /^application\/json/);

    const body = await response.json();
    assertErrorEnvelope(body);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.deepEqual(body.error.details.fields[0].field, 'body');
  });
});
