import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createHistoryStore } from '../src/history/historyStore.js';
import { createMemoryHistoryPort } from '../src/history/localStorageAdapter.js';
import { startApp } from '../src/ui/app.js';

/**
 * Stub mínimo de DOM: suficiente para exercitar a ligação app <-> store
 * sem introduzir dependências (jsdom) no projeto.
 */
function createDocumentStub() {
  const byId = new Map();
  const doc = {
    activeElement: null,
    createElement(tagName) {
      return {
        tagName: tagName.toUpperCase(),
        children: [],
        dataset: {},
        attributes: {},
        listeners: {},
        className: '',
        textContent: '',
        hidden: false,
        disabled: false,
        value: '',
        setAttribute(name, value) {
          this.attributes[name] = String(value);
        },
        getAttribute(name) {
          return this.attributes[name];
        },
        append(...nodes) {
          this.children.push(...nodes);
        },
        replaceChildren(...nodes) {
          this.children = [...nodes];
        },
        addEventListener(type, handler) {
          this.listeners[type] = [...(this.listeners[type] ?? []), handler];
        },
        dispatch(type, event = {}) {
          for (const handler of this.listeners[type] ?? []) {
            handler({ preventDefault() {}, ...event });
          }
        },
        focus() {
          doc.activeElement = this;
        },
      };
    },
    getElementById(id) {
      return byId.get(id) ?? null;
    },
  };

  for (const id of [
    'calculator-form',
    'expression',
    'calculate',
    'expression-error',
    'result',
    'history-title',
    'history-list',
    'history-empty',
    'history-summary',
    'history-status',
    'history-warning',
    'clear-history',
  ]) {
    byId.set(id, doc.createElement(id === 'expression' ? 'input' : 'div'));
  }

  return doc;
}

function createClock() {
  const start = new Date('2025-02-03T10:00:00').getTime();
  let current = start;
  return () => {
    current += 1_000;
    return new Date(current);
  };
}

function setup(overrides = {}) {
  const doc = createDocumentStub();
  let counter = 0;
  const store =
    overrides.store ??
    createHistoryStore({
      port: overrides.port ?? createMemoryHistoryPort(),
      now: createClock(),
      createId: () => `id-${(counter += 1)}`,
    });

  const app = startApp({ document: doc, store });
  return { doc, store, app, byId: (id) => doc.getElementById(id) };
}

describe('UI da calculadora com histórico', () => {
  it('guarda no histórico o cálculo submetido e mostra-o na lista', () => {
    const { doc, store, byId } = setup();
    const input = byId('expression');
    const form = byId('calculator-form');

    input.value = '(2 + 3) * 4';
    form.dispatch('submit');

    assert.deepEqual(
      store.list().map((entry) => [entry.expression, entry.result]),
      [['(2 + 3) * 4', '20']],
    );

    const list = byId('history-list');
    assert.equal(list.hidden, false);
    assert.equal(list.children.length, 1);
    assert.equal(byId('history-empty').hidden, true);
    assert.equal(byId('clear-history').disabled, false);
    assert.equal(byId('history-summary').textContent, '1 cálculo guardado.');
    assert.equal(byId('history-status').textContent, 'Cálculo guardado no histórico.');
    assert.equal(byId('result').textContent, '20');

    const [item] = list.children;
    assert.equal(item.getAttribute('aria-label').includes('(2 + 3) * 4 é igual a 20'), true);
    const [expression, , result, time] = item.children;
    assert.equal(expression.textContent, '(2 + 3) * 4');
    assert.equal(result.textContent, '20');
    assert.match(time.textContent, /^Hoje, \d{2}:\d{2}$/);
    assert.ok(doc instanceof Object);
  });

  it('apresenta os cálculos do mais recente para o mais antigo', () => {
    const { byId } = setup();
    const input = byId('expression');
    const form = byId('calculator-form');

    input.value = '1 + 1';
    form.dispatch('submit');
    input.value = '2 + 2';
    form.dispatch('submit');

    const results = byId('history-list').children.map((item) => item.children[2].textContent);
    assert.deepEqual(results, ['4', '2']);
    assert.equal(byId('history-summary').textContent, '2 cálculos guardados.');
  });

  it('mostra o erro junto ao campo e não guarda cálculos inválidos', () => {
    const { store, byId } = setup();
    const input = byId('expression');

    input.value = '4 / 0';
    byId('calculator-form').dispatch('submit');

    assert.equal(store.list().length, 0);
    const error = byId('expression-error');
    assert.equal(error.hidden, false);
    assert.equal(error.textContent, 'Não é possível dividir por zero.');
    assert.equal(input.getAttribute('aria-invalid'), 'true');
    assert.equal(byId('history-list').children.length, 0);
    assert.equal(byId('history-empty').hidden, false);
    assert.equal(byId('clear-history').disabled, true);
  });

  it('limpa o histórico e repõe o estado vazio', () => {
    const { store, byId } = setup();
    const input = byId('expression');

    input.value = '9 / 2';
    byId('calculator-form').dispatch('submit');
    byId('clear-history').dispatch('click');

    assert.deepEqual(store.list(), []);
    assert.equal(byId('history-list').children.length, 0);
    assert.equal(byId('history-list').hidden, true);
    assert.equal(byId('history-empty').hidden, false);
    assert.equal(byId('history-summary').textContent, 'Ainda não há cálculos guardados.');
    assert.equal(byId('history-status').textContent, 'Histórico limpo.');
    assert.equal(byId('clear-history').disabled, true);
  });

  it('avisa quando a escrita no dispositivo falha, mantendo o histórico na sessão', () => {
    const store = createHistoryStore({
      port: {
        read: () => [],
        write() {
          throw new Error('quota');
        },
      },
    });
    const { byId } = setup({ store });
    const input = byId('expression');

    input.value = '6 * 7';
    byId('calculator-form').dispatch('submit');

    const warning = byId('history-warning');
    assert.equal(warning.hidden, false);
    assert.match(warning.textContent, /não ficaram guardadas/);
    assert.equal(byId('history-list').children.length, 1);
  });

  it('rejeita arranque sem o markup necessário', () => {
    const emptyDoc = {
      getElementById: () => null,
      createElement: () => ({}),
    };
    assert.throws(() => startApp({ document: emptyDoc, store: createHistoryStore({ port: createMemoryHistoryPort() }) }));
  });
});
