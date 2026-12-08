import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_HISTORY_LIMIT,
  HISTORY_USAGE_MESSAGE,
  parseHistoryArguments,
} from '../src/history.js';

test('sem argumentos usa o limite de apresentação por omissão', () => {
  const parsed = parseHistoryArguments([]);

  assert.deepEqual(parsed, { ok: true, limit: DEFAULT_HISTORY_LIMIT, explicit: false });
  assert.equal(DEFAULT_HISTORY_LIMIT, 20);
});

test('aceita inteiros positivos', () => {
  assert.deepEqual(parseHistoryArguments(['1']), { ok: true, limit: 1, explicit: true });
  assert.deepEqual(parseHistoryArguments(['3']), { ok: true, limit: 3, explicit: true });
  assert.deepEqual(parseHistoryArguments(['10']), { ok: true, limit: 10, explicit: true });
});

test('aceita N maior do que o total de entradas existentes', () => {
  const parsed = parseHistoryArguments(['9999']);

  assert.equal(parsed.ok, true);
  assert.equal(parsed.limit, 9999);
});

test('rejeita texto, decimais, zero, negativos e sinais', () => {
  const invalidArgs = ['abc', '', '0', '-1', '2.5', '+3', '1e3', '0x10', '3a', ' 3'];

  for (const arg of invalidArgs) {
    assert.deepEqual(
      parseHistoryArguments([arg]),
      { ok: false, error: HISTORY_USAGE_MESSAGE },
      `esperava rejeição para ${JSON.stringify(arg)}`,
    );
  }
});

test('rejeita argumentos extra com a mesma mensagem de utilização', () => {
  assert.deepEqual(parseHistoryArguments(['3', '4']), { ok: false, error: HISTORY_USAGE_MESSAGE });
  assert.deepEqual(parseHistoryArguments(['1', '2', '3']), { ok: false, error: HISTORY_USAGE_MESSAGE });
});

test('rejeita inteiros que não são representáveis com segurança', () => {
  assert.deepEqual(
    parseHistoryArguments(['99999999999999999999']),
    { ok: false, error: HISTORY_USAGE_MESSAGE },
  );
});

test('mensagem de utilização é objetiva', () => {
  assert.equal(HISTORY_USAGE_MESSAGE, 'Uso: history [N] — N deve ser um inteiro positivo.');
});
