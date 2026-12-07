import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SessionHistory } from '../src/domain/history.js';

describe('SessionHistory', () => {
  it('atribui posições sequenciais a partir de 1 por ordem de inserção', () => {
    const history = new SessionHistory();

    history.record('2 + 2', 4);
    history.record('1 / 4', 0.25);

    assert.deepEqual(history.all(), [
      { position: 1, expression: '2 + 2', result: 4 },
      { position: 2, expression: '1 / 4', result: 0.25 },
    ]);
    assert.equal(history.size, 2);
  });

  it('devolve o registo da posição pedida', () => {
    const history = new SessionHistory();
    history.record('2 + 2', 4);

    assert.deepEqual(history.atPosition(1), { position: 1, expression: '2 + 2', result: 4 });
    assert.equal(history.atPosition(2), undefined);
    assert.equal(history.atPosition(0), undefined);
    assert.equal(history.atPosition(-1), undefined);
  });

  it('expõe uma cópia da lista, impedindo mutação externa', () => {
    const history = new SessionHistory();
    history.record('2 + 2', 4);

    const snapshot = history.all() as { position: number }[];
    snapshot.push({ position: 99 });

    assert.equal(history.size, 1);
  });

  it('tem âmbito exclusivo da instância', () => {
    const first = new SessionHistory();
    first.record('2 + 2', 4);

    const second = new SessionHistory();

    assert.equal(second.size, 0);
    assert.deepEqual(second.all(), []);
  });
});
