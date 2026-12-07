import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildSummary, formatTimestamp, toHistoryView } from '../src/ui/historyView.js';

// Datas em hora local para que os testes não dependam do timezone da máquina.
const NOW = new Date('2025-02-03T15:00:00');

describe('formatTimestamp', () => {
  it('usa "Hoje" para o mesmo dia', () => {
    assert.equal(formatTimestamp('2025-02-03T10:30:00', { now: NOW }), 'Hoje, 10:30');
  });

  it('usa "Ontem" para o dia anterior', () => {
    assert.equal(formatTimestamp('2025-02-02T23:05:00', { now: NOW }), 'Ontem, 23:05');
  });

  it('usa a data completa para datas antigas (ou futuras)', () => {
    assert.equal(formatTimestamp('2025-01-20T08:00:00', { now: NOW }), '20/01/2025, 08:00');
  });

  it('é resiliente a datas inválidas', () => {
    assert.equal(formatTimestamp('não é data', { now: NOW }), 'Data desconhecida');
    assert.equal(formatTimestamp(undefined, { now: NOW }), 'Data desconhecida');
  });
});

describe('toHistoryView', () => {
  it('mapeia entradas para view models com rótulo acessível', () => {
    const [item] = toHistoryView(
      [{ id: 'abc', expression: '(2 + 3) * 4', result: '20', createdAt: '2025-02-03T10:30:00' }],
      { now: NOW },
    );

    assert.equal(item.id, 'abc');
    assert.equal(item.expression, '(2 + 3) * 4');
    assert.equal(item.result, '20');
    assert.equal(item.timeLabel, 'Hoje, 10:30');
    assert.equal(item.timeDateTime, '2025-02-03T10:30:00');
    assert.equal(item.accessibleLabel, '(2 + 3) * 4 é igual a 20 (Hoje, 10:30)');
  });

  it('devolve lista vazia para entradas não-array', () => {
    assert.deepEqual(toHistoryView(undefined), []);
    assert.deepEqual(toHistoryView(null), []);
  });

  it('preserva a ordem (mais recente primeiro)', () => {
    const view = toHistoryView(
      [
        { id: 'b', expression: '2 + 2', result: '4', createdAt: '2025-02-03T10:00:00' },
        { id: 'a', expression: '1 + 1', result: '2', createdAt: '2025-02-02T10:00:00' },
      ],
      { now: NOW },
    );
    assert.deepEqual(
      view.map((item) => item.id),
      ['b', 'a'],
    );
  });
});

describe('buildSummary', () => {
  it('descreve o estado vazio', () => {
    assert.equal(buildSummary(0), 'Ainda não há cálculos guardados.');
  });

  it('usa singular e plural corretamente', () => {
    assert.equal(buildSummary(1), '1 cálculo guardado.');
    assert.equal(buildSummary(3), '3 cálculos guardados.');
  });

  it('indica quando o limite está a cortar o histórico', () => {
    assert.equal(buildSummary(2, { limit: 2 }), '2 cálculos guardados. A mostrar os 2 mais recentes.');
    assert.equal(buildSummary(1, { limit: 50 }), '1 cálculo guardado.');
  });

  it('é resiliente a contagens inválidas', () => {
    assert.equal(buildSummary(-1), 'Ainda não há cálculos guardados.');
    assert.equal(buildSummary(undefined), 'Ainda não há cálculos guardados.');
  });
});
