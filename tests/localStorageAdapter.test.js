import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  HISTORY_STORAGE_KEY,
  createHistoryPort,
  createMemoryHistoryPort,
} from '../src/history/localStorageAdapter.js';
import { createHistoryStore } from '../src/history/historyStore.js';

function createFakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem(key) {
      return data.has(key) ? data.get(key) : null;
    },
    setItem(key, value) {
      data.set(key, String(value));
    },
    removeItem(key) {
      data.delete(key);
    },
    dump() {
      return Object.fromEntries(data);
    },
  };
}

describe('createHistoryPort', () => {
  it('faz round-trip de escrita/leitura em JSON', () => {
    const storage = createFakeStorage();
    const port = createHistoryPort({ storage });
    const entries = [{ id: '1', expression: '1 + 1', result: '2', createdAt: '2025-02-03T10:00:00.000Z' }];

    port.write(entries);
    assert.deepEqual(port.read(), entries);
    assert.ok(storage.dump()[HISTORY_STORAGE_KEY]);
  });

  it('devolve lista vazia quando a chave não existe', () => {
    const port = createHistoryPort({ storage: createFakeStorage() });
    assert.deepEqual(port.read(), []);
  });

  it('tolera conteúdo corrompido ou de tipo inesperado', () => {
    const corrupted = createHistoryPort({ storage: createFakeStorage({ [HISTORY_STORAGE_KEY]: '{oops' }) });
    assert.deepEqual(corrupted.read(), []);

    const notAnArray = createHistoryPort({
      storage: createFakeStorage({ [HISTORY_STORAGE_KEY]: '{"entries":[]}' }),
    });
    assert.deepEqual(notAnArray.read(), []);
  });

  it('propaga falhas de escrita para o store poder avisar o utilizador', () => {
    const failingStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    const store = createHistoryStore({ port: createHistoryPort({ storage: failingStorage }) });
    store.record({ expression: '1 + 1', result: '2' });

    const snapshot = store.getSnapshot();
    assert.equal(snapshot.entries.length, 1);
    assert.equal(snapshot.error.code, 'PERSISTENCE_UNAVAILABLE');
  });

  it('cai para o port em memória quando não existe storage', () => {
    const port = createHistoryPort({ storage: null });
    port.write([{ id: '1', expression: '2', result: '2', createdAt: '2025-02-03T10:00:00.000Z' }]);
    assert.equal(port.read().length, 1);
  });

  it('port em memória isola o estado do chamador', () => {
    const port = createMemoryHistoryPort();
    const entries = [{ id: '1', expression: '1', result: '1', createdAt: '2025-02-03T10:00:00.000Z' }];
    port.write(entries);
    entries[0].result = 'adulterado';

    assert.equal(port.read()[0].result, '1');
  });
});
