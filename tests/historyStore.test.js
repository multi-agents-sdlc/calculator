import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  HistoryValidationError,
  createHistoryStore,
  normalizeEntries,
} from '../src/history/historyStore.js';

function createFakePort(initialState = []) {
  let state = initialState;
  return {
    read() {
      return state;
    },
    write(entries) {
      state = entries;
    },
    dump() {
      return state;
    },
  };
}

function createClock(initialIso = '2025-02-03T10:00:00.000Z') {
  let current = new Date(initialIso).getTime();
  return {
    now: () => new Date(current),
    advance(ms) {
      current += ms;
    },
  };
}

function createIdGenerator() {
  let counter = 0;
  return () => `id-${(counter += 1)}`;
}

function buildStore(overrides = {}) {
  const port = overrides.port ?? createFakePort();
  const clock = overrides.clock ?? createClock();
  const store = createHistoryStore({
    port,
    limit: overrides.limit ?? 50,
    now: clock.now,
    createId: overrides.createId ?? createIdGenerator(),
  });
  return { store, port, clock };
}

describe('createHistoryStore', () => {
  it('guarda o cálculo realizado e lista-o do mais recente para o mais antigo', () => {
    const { store, clock } = buildStore();

    const first = store.record({ expression: '2 + 2', result: '4' });
    clock.advance(60_000);
    const second = store.record({ expression: '(2 + 3) * 4', result: '20' });

    assert.deepEqual(first, {
      id: 'id-1',
      expression: '2 + 2',
      result: '4',
      createdAt: '2025-02-03T10:00:00.000Z',
    });
    assert.equal(second.id, 'id-2');
    assert.deepEqual(
      store.list().map((entry) => entry.expression),
      ['(2 + 3) * 4', '2 + 2'],
    );
  });

  it('normaliza espaços e aceita resultado numérico', () => {
    const { store } = buildStore();
    const entry = store.record({ expression: '  7 * 6  ', result: 42 });
    assert.equal(entry.expression, '7 * 6');
    assert.equal(entry.result, '42');
  });

  it('persiste no port e recarrega num novo store', () => {
    const port = createFakePort();
    const { store } = buildStore({ port });
    store.record({ expression: '9 / 2', result: '4.5' });

    assert.equal(port.dump().length, 1);

    const { store: reloaded } = buildStore({ port });
    assert.deepEqual(
      reloaded.list().map((entry) => [entry.expression, entry.result]),
      [['9 / 2', '4.5']],
    );
  });

  it('ignora registos corrompidos provenientes da persistência', () => {
    const port = createFakePort([
      { id: 'ok', expression: '1 + 1', result: '2', createdAt: '2025-02-03T10:00:00.000Z' },
      { id: 'sem-resultado', expression: '1 + 1', createdAt: '2025-02-03T10:00:00.000Z' },
      { id: 'ok', expression: 'duplicado', result: '2', createdAt: '2025-02-03T10:00:00.000Z' },
      { id: 'data-invalida', expression: '1 + 1', result: '2', createdAt: 'não é data' },
      null,
      'texto',
    ]);
    const { store } = buildStore({ port });

    assert.deepEqual(store.list(), [
      { id: 'ok', expression: '1 + 1', result: '2', createdAt: '2025-02-03T10:00:00.000Z' },
    ]);
  });

  it('não lança quando a persistência devolve lixo em vez de uma lista', () => {
    const port = { read: () => ({ entries: 'x' }), write: () => {} };
    const { store } = buildStore({ port });
    assert.deepEqual(store.list(), []);
  });

  it('aplica o limite máximo guardando os mais recentes', () => {
    const { store, clock } = buildStore({ limit: 2, port: createFakePort() });

    store.record({ expression: '1 + 1', result: '2' });
    clock.advance(1_000);
    store.record({ expression: '2 + 2', result: '4' });
    clock.advance(1_000);
    store.record({ expression: '3 + 3', result: '6' });

    assert.deepEqual(
      store.list().map((entry) => entry.expression),
      ['3 + 3', '2 + 2'],
    );
  });

  it('rejeita entradas inválidas sem escrever nada', () => {
    const port = createFakePort();
    const writes = [];
    const { store } = buildStore({
      port: {
        read: port.read,
        write(entries) {
          writes.push(entries);
          port.write(entries);
        },
      },
    });

    assert.throws(
      () => store.record({ expression: '   ', result: '0' }),
      (error) => error instanceof HistoryValidationError && error.code === 'EXPRESSION_EMPTY',
    );
    assert.throws(
      () => store.record({ expression: '1 + 1', result: '' }),
      (error) => error instanceof HistoryValidationError && error.code === 'RESULT_INVALID',
    );
    assert.throws(
      () => store.record({ expression: 'x'.repeat(201), result: '1' }),
      (error) => error instanceof HistoryValidationError && error.code === 'EXPRESSION_TOO_LONG',
    );

    assert.deepEqual(store.list(), []);
    assert.deepEqual(writes, []);
  });

  it('notifica subscritores e permite cancelar a subscrição', () => {
    const { store } = buildStore();
    const snapshots = [];
    const unsubscribe = store.subscribe((snapshot) => snapshots.push(snapshot));

    store.record({ expression: '1 + 1', result: '2' });
    store.clear();
    unsubscribe();
    store.record({ expression: '3 + 3', result: '6' });

    assert.equal(snapshots.length, 2);
    assert.equal(snapshots[0].entries.length, 1);
    assert.equal(snapshots[1].entries.length, 0);
  });

  it('mantém o histórico em memória quando a escrita falha e expõe o erro', () => {
    const { store } = buildStore({
      port: {
        read: () => [],
        write() {
          throw new Error('QuotaExceededError');
        },
      },
    });

    store.record({ expression: '5 * 5', result: '25' });

    const snapshot = store.getSnapshot();
    assert.equal(snapshot.entries.length, 1);
    assert.equal(snapshot.error.code, 'PERSISTENCE_UNAVAILABLE');
    assert.match(snapshot.error.message, /não ficaram guardadas/);
  });

  it('limpa o histórico e persiste a limpeza', () => {
    const port = createFakePort();
    const { store } = buildStore({ port });
    store.record({ expression: '1 + 1', result: '2' });
    store.clear();

    assert.deepEqual(store.list(), []);
    assert.deepEqual(port.dump(), []);
  });

  it('valida os argumentos de construção', () => {
    assert.throws(() => createHistoryStore({}), TypeError);
    assert.throws(() => createHistoryStore({ port: createFakePort(), limit: 0 }), TypeError);
  });
});

describe('normalizeEntries', () => {
  it('devolve lista vazia para entradas não-array', () => {
    assert.deepEqual(normalizeEntries(undefined), []);
    assert.deepEqual(normalizeEntries('nope'), []);
  });

  it('ordena por data decrescente', () => {
    const entries = normalizeEntries([
      { id: 'a', expression: '1', result: '1', createdAt: '2025-01-01T00:00:00.000Z' },
      { id: 'b', expression: '2', result: '2', createdAt: '2025-03-01T00:00:00.000Z' },
    ]);
    assert.deepEqual(
      entries.map((entry) => entry.id),
      ['b', 'a'],
    );
  });
});
