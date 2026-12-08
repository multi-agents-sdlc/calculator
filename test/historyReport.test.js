import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { SessionHistory } from '../src/calculator/history.js';
import {
  DEFAULT_HISTORY_LIMIT,
  EMPTY_HISTORY_MESSAGE,
  buildHistoryEntryLookup,
  buildHistoryLines,
  formatHistoryEntry,
} from '../src/calculator/historyReport.js';

/**
 * @param {SessionHistory} history
 * @param {Array<[string, number]>} entries
 */
function seed(history, entries) {
  for (const [expression, result] of entries) {
    history.add({ expression, result });
  }
}

describe('SessionHistory', () => {
  it('atribui posições sequenciais a partir de 1', () => {
    const history = new SessionHistory();
    assert.equal(history.size, 0);

    history.add({ expression: '1 + 1', result: 2 });
    history.add({ expression: '2 + 2', result: 4 });

    assert.deepEqual(history.list(), [
      { position: 1, expression: '1 + 1', result: 2 },
      { position: 2, expression: '2 + 2', result: 4 },
    ]);
  });

  it('devolve cópias, protegendo o estado interno', () => {
    const history = new SessionHistory();
    history.add({ expression: '1 + 1', result: 2 });

    history.list()[0].expression = 'alterado';

    assert.equal(history.find(1)?.expression, '1 + 1');
  });

  it('devolve os registos mais recentes até ao limite, por ordem cronológica', () => {
    const history = new SessionHistory();
    seed(history, [
      ['1 + 1', 2],
      ['2 + 2', 4],
      ['3 + 3', 6],
    ]);

    assert.deepEqual(
      history.recent(2).map((record) => record.position),
      [2, 3],
    );
    assert.deepEqual(history.recent(0), []);
  });
});

describe('buildHistoryLines', () => {
  it('apresenta mensagem explícita quando o histórico está vazio', () => {
    const history = new SessionHistory();

    assert.deepEqual(buildHistoryLines(history), [EMPTY_HISTORY_MESSAGE]);
  });

  it('lista posição, expressão e resultado por ordem cronológica', () => {
    const history = new SessionHistory();
    seed(history, [
      ['1 + 2', 3],
      ['10 / 4', 2.5],
    ]);

    assert.deepEqual(buildHistoryLines(history), ['1: 1 + 2 = 3', '2: 10 / 4 = 2.5']);
  });

  it('limita a listagem aos registos mais recentes e indica o total', () => {
    const history = new SessionHistory();
    seed(history, [
      ['1 + 1', 2],
      ['2 + 2', 4],
      ['3 + 3', 6],
    ]);

    assert.deepEqual(buildHistoryLines(history, { limit: 2 }), [
      '2: 2 + 2 = 4',
      '3: 3 + 3 = 6',
      'A mostrar os 2 registos mais recentes de 3 registos da sessão.',
    ]);
  });

  it('usa o limite predefinido de apresentação', () => {
    const history = new SessionHistory();
    for (let position = 1; position <= DEFAULT_HISTORY_LIMIT + 1; position += 1) {
      history.add({ expression: `${position}`, result: position });
    }

    const lines = buildHistoryLines(history);

    assert.equal(lines.length, DEFAULT_HISTORY_LIMIT + 1);
    assert.equal(lines[0], `2: 2 = 2`);
    assert.equal(
      lines.at(-1),
      `A mostrar os ${DEFAULT_HISTORY_LIMIT} registos mais recentes de ${DEFAULT_HISTORY_LIMIT + 1} registos da sessão.`,
    );
  });
});

describe('buildHistoryEntryLookup', () => {
  it('devolve a expressão e o resultado da posição pedida', () => {
    const history = new SessionHistory();
    seed(history, [['4 * 4', 16]]);

    assert.deepEqual(buildHistoryEntryLookup(history, 1), {
      ok: true,
      lines: [formatHistoryEntry({ position: 1, expression: '4 * 4', result: 16 })],
    });
  });

  it('devolve erro claro para posição inexistente', () => {
    const history = new SessionHistory();
    seed(history, [['4 * 4', 16]]);

    const missing = buildHistoryEntryLookup(history, 7);
    assert.equal(missing.ok, false);
    assert.match(missing.lines[0], /Posição 7 não existe no histórico/);
    assert.match(missing.lines[0], /1 registos/);
  });

  it('devolve erro claro quando o histórico está vazio', () => {
    const history = new SessionHistory();
    const missing = buildHistoryEntryLookup(history, 1);

    assert.equal(missing.ok, false);
    assert.match(missing.lines[0], /o histórico está vazio/);
  });
});
