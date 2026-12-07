import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  DEFAULT_EMPTY_MESSAGE,
  formatNumber,
  formatTimestamp,
  renderHistory,
  toHistoryViewModels,
} from '../src/history-view.js';
import { createDocument } from './support/fake-dom.js';

const ENTRIES = [
  {
    id: 'a',
    expression: '2+2',
    result: 4,
    createdAt: '2025-03-01T09:30:00.000Z',
  },
  {
    id: 'b',
    expression: '0.1+0.2',
    result: 0.3,
    createdAt: '2025-03-01T09:31:00.000Z',
  },
];

describe('formatNumber / formatTimestamp', () => {
  it('formata números e datas em pt-PT', () => {
    assert.equal(formatNumber(1234.5, 'pt-PT'), '1234,5');
    assert.match(formatTimestamp('2025-03-01T09:30:00.000Z', 'pt-PT'), /2025/);
  });

  it('devolve marcadores seguros para valores inválidos', () => {
    assert.equal(formatNumber(Number.NaN), '—');
    assert.equal(formatTimestamp('não-é-data'), '');
  });
});

describe('toHistoryViewModels', () => {
  it('mantém a ordem recebida (mais recentes primeiro) e formata os campos', () => {
    const models = toHistoryViewModels(ENTRIES, { locale: 'pt-PT' });

    assert.deepEqual(
      models.map((model) => model.id),
      ['a', 'b'],
    );
    assert.equal(models[0].expression, '2+2');
    assert.equal(models[0].result, '4');
    assert.equal(models[0].createdAt, '2025-03-01T09:30:00.000Z');
    assert.match(models[0].timestamp, /2025/);
  });
});

describe('renderHistory', () => {
  it('mostra a lista de cálculos guardados com expressão, resultado e data', () => {
    const doc = createDocument();
    const container = doc.createElement('div');

    const models = renderHistory(doc, container, ENTRIES, { locale: 'pt-PT' });

    assert.equal(models.length, 2);
    assert.equal(container.dataset.state, 'filled');

    const [list] = container.querySelectorAll('ol');
    assert.ok(list, 'esperava uma lista ordenada');
    assert.equal(list.getAttribute('aria-label'), 'Histórico de cálculos');

    const items = container.querySelectorAll('li');
    assert.equal(items.length, 2);
    assert.equal(items[0].getAttribute('data-history-id'), 'a');

    assert.equal(items[0].find((node) => node.className === 'history-item__expression').textContent, '2+2 =');
    assert.equal(items[0].find((node) => node.tagName === 'OUTPUT').textContent, '4');

    const time = items[0].find((node) => node.tagName === 'TIME');
    assert.equal(time.getAttribute('datetime'), '2025-03-01T09:30:00.000Z');
    assert.match(time.textContent, /2025/);
  });

  it('anuncia estado vazio quando não há cálculos', () => {
    const doc = createDocument();
    const container = doc.createElement('div');

    const models = renderHistory(doc, container, []);

    assert.deepEqual(models, []);
    assert.equal(container.dataset.state, 'empty');
    assert.equal(container.textContent, DEFAULT_EMPTY_MESSAGE);
  });

  it('substitui o conteúdo anterior ao renderizar de novo', () => {
    const doc = createDocument();
    const container = doc.createElement('div');

    renderHistory(doc, container, ENTRIES);
    renderHistory(doc, container, ENTRIES.slice(0, 1));

    assert.equal(container.querySelectorAll('li').length, 1);

    renderHistory(doc, container, []);

    assert.equal(container.querySelectorAll('li').length, 0);
    assert.equal(container.dataset.state, 'empty');
  });

  it('permite personalizar a mensagem de estado vazio', () => {
    const doc = createDocument();
    const container = doc.createElement('div');

    renderHistory(doc, container, [], { emptyMessage: 'Sem cálculos.' });

    assert.equal(container.textContent, 'Sem cálculos.');
  });
});
