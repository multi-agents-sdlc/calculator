import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  DEFAULT_HISTORY_LIMIT,
  EMPTY_HISTORY_MESSAGE,
  SessionHistory,
  renderHistoryLines,
} from '../src/history.js';

test('histórico começa vazio em cada instância (sessão ativa)', () => {
  const history = new SessionHistory();
  assert.equal(history.size, 0);
  assert.deepEqual(history.entries(), []);
  assert.deepEqual(renderHistoryLines(history), [EMPTY_HISTORY_MESSAGE]);
});

test('cada cálculo registado recebe a posição cronológica seguinte', () => {
  const history = new SessionHistory();
  const first = history.add('2+3', '5');
  const second = history.add('4*5', '20');

  assert.deepEqual(first, { index: 1, expression: '2+3', result: '5' });
  assert.deepEqual(second, { index: 2, expression: '4*5', result: '20' });
  assert.equal(history.size, 2);
});

test('o resultado é guardado como texto do momento do cálculo', () => {
  const history = new SessionHistory();
  history.add('1/3', '0.333333333333');
  assert.equal(history.entries()[0].result, '0.333333333333');
});

test('últimas N entradas preservam a numeração original', () => {
  const history = new SessionHistory();
  for (let i = 1; i <= 10; i += 1) {
    history.add(`${i}+0`, String(i));
  }

  const lastThree = history.last(3);
  assert.deepEqual(
    lastThree.map((entry) => entry.index),
    [8, 9, 10],
  );
});

test('limite inválido é rejeitado', () => {
  const history = new SessionHistory();
  assert.throws(() => history.last(0), RangeError);
  assert.throws(() => history.last(-1), RangeError);
});

test('renderização indica entradas anteriores não apresentadas', () => {
  const history = new SessionHistory();
  for (let i = 1; i <= 50; i += 1) {
    history.add(`${i}+0`, String(i));
  }

  const lines = renderHistoryLines(history);
  assert.equal(lines.length, DEFAULT_HISTORY_LIMIT + 1);
  assert.match(lines[0], /30 entradas anteriores não apresentadas/);
  assert.equal(lines[1], '31: 31+0 = 31');
  assert.equal(lines.at(-1), '50: 50+0 = 50');
});
