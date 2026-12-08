import test from 'node:test';
import assert from 'node:assert/strict';

import { CalculationHistory, DEFAULT_HISTORY_LIMIT } from '../src/calculator/history.js';

test('registo guarda expressão, resultado e posição sequencial a partir de 1', () => {
  const history = new CalculationHistory();

  const first = history.append({ expression: '2+2', result: '4' });
  const second = history.append({ expression: '3*3', result: '9' });

  assert.deepEqual(first, { position: 1, expression: '2+2', result: '4' });
  assert.deepEqual(second, { position: 2, expression: '3*3', result: '9' });
  assert.equal(history.size, 2);
});

test('o quarto cálculo recebe a posição seguinte e as anteriores não mudam', () => {
  const history = new CalculationHistory();
  const firstThree = [
    history.append({ expression: '1+1', result: '2' }),
    history.append({ expression: '2+2', result: '4' }),
    history.append({ expression: '3+3', result: '6' }),
  ].map((entry) => ({ ...entry }));

  const fourth = history.append({ expression: '4+4', result: '8' });

  assert.equal(fourth.position, 4);
  assert.deepEqual(
    history.entries().slice(0, 3).map((entry) => ({ ...entry })),
    firstThree,
  );
});

test('a ordem de inserção coincide com a ordem de execução e não há posições duplicadas', () => {
  const history = new CalculationHistory();
  const expressions = ['10-2', '8/4', '2*5', '1+0', '7-7'];

  for (const expression of expressions) {
    history.append({ expression, result: 'x' });
  }

  const entries = history.entries();

  assert.deepEqual(
    entries.map((entry) => entry.expression),
    expressions,
  );

  const positions = entries.map((entry) => entry.position);
  assert.deepEqual(positions, [1, 2, 3, 4, 5]);
  assert.equal(new Set(positions).size, positions.length);
});

test('list devolve os registos mais recentes até ao limite e o total existente', () => {
  const history = new CalculationHistory();

  for (let index = 1; index <= 12; index += 1) {
    history.append({ expression: `${index}+0`, result: String(index) });
  }

  const page = history.list(5);

  assert.equal(page.total, 12);
  assert.equal(page.limit, 5);
  assert.deepEqual(
    page.entries.map((entry) => entry.position),
    [8, 9, 10, 11, 12],
  );
});

test('list usa o limite de apresentação por omissão quando não é indicado', () => {
  const history = new CalculationHistory();

  for (let index = 1; index <= DEFAULT_HISTORY_LIMIT + 3; index += 1) {
    history.append({ expression: `${index}+0`, result: String(index) });
  }

  const page = history.list();

  assert.equal(page.limit, DEFAULT_HISTORY_LIMIT);
  assert.equal(page.entries.length, DEFAULT_HISTORY_LIMIT);
  assert.equal(page.total, DEFAULT_HISTORY_LIMIT + 3);
});

test('list com histórico vazio devolve coleção vazia e total zero', () => {
  const history = new CalculationHistory();

  const page = history.list();

  assert.deepEqual(page.entries, []);
  assert.equal(page.total, 0);
});

test('get devolve o registo da posição e undefined para posições inexistentes', () => {
  const history = new CalculationHistory();
  history.append({ expression: '5-3', result: '2' });

  assert.deepEqual(history.get(1), { position: 1, expression: '5-3', result: '2' });
  assert.equal(history.get(2), undefined);
  assert.equal(history.get(0), undefined);
  assert.equal(history.get(-1), undefined);
  assert.equal(history.get(1.5), undefined);
});

test('os registos devolvidos são imutáveis', () => {
  const history = new CalculationHistory();
  const entry = history.append({ expression: '1+1', result: '2' });

  assert.throws(() => {
    entry.position = 99;
  }, TypeError);

  assert.equal(history.entries()[0].position, 1);
});

test('clear descarta a coleção para uma sessão nova recomeçar na posição 1', () => {
  const history = new CalculationHistory();
  history.append({ expression: '1+1', result: '2' });

  history.clear();

  assert.equal(history.size, 0);
  assert.equal(history.append({ expression: '2+2', result: '4' }).position, 1);
});

test('append rejeita registos incompletos', () => {
  const history = new CalculationHistory();

  assert.throws(() => history.append({ result: '4' }), TypeError);
  assert.throws(() => history.append({ expression: '2+2' }), TypeError);
  assert.equal(history.size, 0);
});
