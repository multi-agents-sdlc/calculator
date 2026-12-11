import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { createApp } from '../src/app.js';

/**
 * Sobe a app numa porta efémera (PORT=0) isolada por ficheiro de teste.
 */
async function listen(app) {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  return {
    server,
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

describe('GET /health', () => {
  let context;

  before(async () => {
    context = await listen(createApp());
  });

  after(async () => {
    await context.close();
  });

  it('devolve 200 com { status: "ok" } em application/json', async () => {
    const response = await fetch(`${context.baseUrl}/health`);

    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') ?? '', /^application\/json/);
    assert.deepEqual(await response.json(), { status: 'ok' });
  });

  it('não anuncia o framework na resposta', async () => {
    const response = await fetch(`${context.baseUrl}/health`);

    assert.equal(response.headers.get('x-powered-by'), null);
  });
});
