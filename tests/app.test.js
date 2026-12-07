import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { resolveStorage } from '../src/app.js';

describe('resolveStorage', () => {
  it('usa o localStorage quando está acessível', () => {
    const storage = {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    };

    assert.equal(resolveStorage({ localStorage: storage }), storage);
  });

  it('cai para memória quando o localStorage atira erro (modo privado)', () => {
    const win = {
      get localStorage() {
        throw new Error('SecurityError');
      },
    };

    const storage = resolveStorage(win);
    storage.setItem('calculator.history', '[]');

    assert.equal(storage.getItem('calculator.history'), '[]');
  });

  it('cai para memória quando o localStorage não existe', () => {
    const storage = resolveStorage({});

    storage.setItem('k', 'v');

    assert.equal(storage.getItem('k'), 'v');
    assert.equal(storage.getItem('ausente'), null);
  });
});
