import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_HISTORY_LIMIT, History } from '../src/history.js';

test('acrescenta registos com posições sequenciais a começar em 1', () => {
  const history = new History();

  assert.equal(history.size, 0);

  const first = history.append('1+1', '2');
  const second = history.append('2*3', '6');
  const third = history.append('10/4', '2.5');

  assert.deepEqual(first, { position: 1, expression: '1+1', result: '2' });
  assert.deepEqual(second, { position: 2, expression: '2*3', result: '6' });
  assert.deepEqual(third, { position: 3, expression: '10/4', result: '2.5' });
  assert.equal(history.size, 3);
});

test('a ordem de inserção coincide com a ordem de execução e não há posições duplicadas', () => {
  const history = new History();
  const expressions = ['1+1', '2+2', '3+3', '4+4', '5+5'];

  expressions.forEach((expression) => history.append(expression, '0'));

  const entries = history.entries();
  assert.deepEqual(
    entries.map((entry) => entry.expression),
    expressions,
  );

  const positions = entries.map((entry) => entry.position);
  assert.deepEqual(positions, [1, 2, 3, 4, 5]);
  assert.equal(new Set(positions).size, positions.length);
});

test('a quarta execução recebe a posição seguinte e não altera as anteriores', () => {
  const history = new History();

  history.append('1', '1');
  history.append('2', '2');
  history.append('3', '3');
  const beforeFourth = history.entries();

  const fourth = history.append('4', '4');

  assert.equal(fourth.position, 4);
  assert.deepEqual(history.entries().slice(0, 3), beforeFourth);
});

test('os registos são imutáveis depois de inseridos', () => {
  const history = new History();
  const entry = history.append('2+2', '4');

  assert.throws(() => {
    /** @type {any} */ (entry).result = '5';
  }, TypeError);
});

test('recent devolve os registos mais recentes por ordem cronológica', () => {
  const history = new History();
  for (let index = 1; index <= 12; index += 1) {
    history.append(`${index}+0`, String(index));
  }

  const recent = history.recent(3);
  assert.deepEqual(
    recent.map((entry) => entry.position),
    [10, 11, 12],
  );

  const byDefault = history.recent();
  assert.equal(byDefault.length, DEFAULT_HISTORY_LIMIT);
  assert.equal(byDefault.at(-1)?.position, 12);
});

test('recent tolera limites inválidos usando o limite por omissão', () => {
  const history = new History();
  history.append('1+1', '2');

  assert.equal(history.recent(0).length, 1);
  assert.equal(history.recent(-5).length, 1);
  assert.equal(history.recent(Number.NaN).length, 1);
});

test('findByPosition encontra registos existentes e devolve null para posições ausentes', () => {
  const history = new History();
  history.append('1+1', '2');
  history.append('2+2', '4');

  assert.deepEqual(history.findByPosition(2), { position: 2, expression: '2+2', result: '4' });
  assert.equal(history.findByPosition(3), null);
  assert.equal(history.findByPosition(0), null);
  assert.equal(history.findByPosition(1.5), null);
});

test('append rejeita valores que não sejam texto', () => {
  const history = new History();

  assert.throws(() => history.append(/** @type {any} */ (1), '2'), TypeError);
  assert.throws(() => history.append('1', /** @type {any} */ (2)), TypeError);
  assert.equal(history.size, 0);
});
