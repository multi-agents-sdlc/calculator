import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DEFAULT_STORAGE_KEY, HistoryStore, createMemoryStorage } from '../src/history-store.js';

function sequentialStore(options = {}) {
  let counter = 0;
  return new HistoryStore({
    now: () => `2025-02-0${(counter += 1)}T12:00:00.000Z`,
    idFactory: () => `id-${counter}`,
    ...options,
  });
}

describe('HistoryStore', () => {
  it('guarda entradas com identificador e data de criação', () => {
    const history = sequentialStore();

    const entry = history.record({ expression: '1+1', result: 2 });

    assert.equal(entry.id, 'id-1');
    assert.equal(entry.expression, '1+1');
    assert.equal(entry.result, 2);
    assert.equal(entry.createdAt, '2025-02-01T12:00:00.000Z');
    assert.ok(Object.isFrozen(entry));
    assert.equal(history.size, 1);
  });

  it('lista as entradas mais recentes primeiro', () => {
    const history = sequentialStore();

    history.record({ expression: '1+1', result: 2 });
    history.record({ expression: '2+2', result: 4 });
    history.record({ expression: '3+3', result: 6 });

    assert.deepEqual(
      history.list().map((entry) => entry.expression),
      ['3+3', '2+2', '1+1'],
    );
    assert.deepEqual(
      history.list({ limit: 2 }).map((entry) => entry.expression),
      ['3+3', '2+2'],
    );
  });

  it('devolve uma cópia, não a estrutura interna', () => {
    const history = sequentialStore();
    history.record({ expression: '1+1', result: 2 });

    const snapshot = history.list();
    snapshot.push({ id: 'x', expression: '9+9', result: 18, createdAt: '2025-02-01T00:00:00.000Z' });

    assert.equal(history.size, 1);
  });

  it('respeita o limite de entradas guardadas', () => {
    const history = sequentialStore({ limit: 2 });

    history.record({ expression: '1', result: 1 });
    history.record({ expression: '2', result: 2 });
    history.record({ expression: '3', result: 3 });

    assert.equal(history.size, 2);
    assert.deepEqual(
      history.list().map((entry) => entry.expression),
      ['3', '2'],
    );
  });

  it('limpa o histórico', () => {
    const history = sequentialStore();
    history.record({ expression: '1+1', result: 2 });

    history.clear();

    assert.equal(history.size, 0);
    assert.deepEqual(history.list(), []);
  });

  it('notifica subscritores e permite cancelar a subscrição', () => {
    const history = sequentialStore();
    const received = [];
    const unsubscribe = history.subscribe((entries) => received.push(entries.length));

    history.record({ expression: '1+1', result: 2 });
    history.record({ expression: '2+2', result: 4 });
    unsubscribe();
    history.record({ expression: '3+3', result: 6 });

    assert.deepEqual(received, [1, 2]);
  });

  it('persiste e recarrega as entradas do adaptador', () => {
    const storage = createMemoryStorage();
    const first = sequentialStore({ storage });
    first.record({ expression: '4*4', result: 16 });

    const raw = storage.getItem(DEFAULT_STORAGE_KEY);
    assert.ok(raw.includes('4*4'));

    const second = sequentialStore({ storage });
    const [entry] = second.list();
    assert.equal(entry.expression, '4*4');
    assert.equal(entry.result, 16);
  });

  it('sobrevive a dados persistidos corrompidos', () => {
    const brokenJson = createMemoryStorage({ [DEFAULT_STORAGE_KEY]: '{not-json' });
    assert.deepEqual(sequentialStore({ storage: brokenJson }).list(), []);

    const partial = createMemoryStorage({
      [DEFAULT_STORAGE_KEY]: JSON.stringify([
        { id: 'ok', expression: '1+1', result: 2, createdAt: '2025-02-01T00:00:00.000Z' },
        { id: 'sem-resultado', expression: '2+2' },
        'lixo',
      ]),
    });
    assert.deepEqual(
      sequentialStore({ storage: partial }).list().map((entry) => entry.id),
      ['ok'],
    );
  });

  it('continua a funcionar quando o storage rebenta', () => {
    const failingStorage = {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('quota exceeded');
      },
    };
    const history = sequentialStore({ storage: failingStorage });

    history.record({ expression: '5+5', result: 10 });

    assert.equal(history.size, 1);
  });

  it('rejeita cálculos inválidos e limites inválidos', () => {
    const history = sequentialStore();

    assert.throws(() => history.record({ expression: '', result: 1 }), TypeError);
    assert.throws(() => history.record({ expression: '1+1', result: Number.NaN }), TypeError);
    assert.throws(() => history.list({ limit: -1 }), RangeError);
    assert.throws(() => sequentialStore({ limit: 0 }), TypeError);
    assert.throws(() => history.subscribe(null), TypeError);
  });
});
