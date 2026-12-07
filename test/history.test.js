import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  CalculationHistory,
  EMPTY_HISTORY_MESSAGE,
  HISTORY_DISPLAY_LIMIT,
  formatEntryLine,
  unknownPositionMessage,
} from '../src/history.js';

/**
 * @param {number} count
 * @returns {CalculationHistory}
 */
function historyWith(count) {
  const history = new CalculationHistory();
  for (let index = 1; index <= count; index += 1) {
    history.record(`${index} + 1`, String(index + 1));
  }
  return history;
}

describe('CalculationHistory — registo', () => {
  it('cria registos com posição sequencial, expressão e resultado', () => {
    const history = new CalculationHistory();

    const first = history.record('2 + 2', '4');
    const second = history.record('3 * 3', '9');

    assert.deepEqual(first, { position: 1, expression: '2 + 2', result: '4' });
    assert.deepEqual(second, { position: 2, expression: '3 * 3', result: '9' });
    assert.equal(history.size, 2);
  });

  it('mantém a ordem cronológica dos registos', () => {
    const history = historyWith(3);

    assert.deepEqual(
      history.entries().map((entry) => entry.position),
      [1, 2, 3],
    );
  });
});

describe('CalculationHistory — histórico vazio', () => {
  it('apresenta mensagem explícita sem lançar erro', () => {
    const history = new CalculationHistory();

    const listing = history.formatList();

    assert.equal(listing.empty, true);
    assert.equal(listing.total, 0);
    assert.equal(listing.shown, 0);
    assert.equal(listing.truncated, false);
    assert.deepEqual(listing.lines, [EMPTY_HISTORY_MESSAGE]);
    assert.match(listing.lines[0], /Sem cálculos registados/);
  });

  it('devolve mensagem clara para posição inexistente quando o histórico está vazio', () => {
    const history = new CalculationHistory();

    const result = history.formatEntry(1);

    assert.equal(result.ok, false);
    assert.match(result.lines[0], /não existe registo na posição 1/);
    assert.equal(history.size, 0);
  });
});

describe('CalculationHistory — limite de apresentação', () => {
  it(`omite os registos mais antigos acima do limite (${HISTORY_DISPLAY_LIMIT}) e indica o total`, () => {
    const total = HISTORY_DISPLAY_LIMIT + 5;
    const history = historyWith(total);

    const listing = history.formatList();

    assert.equal(listing.empty, false);
    assert.equal(listing.truncated, true);
    assert.equal(listing.total, total);
    assert.equal(listing.shown, HISTORY_DISPLAY_LIMIT);
    // registos mais recentes primeiro na janela: posição (total - limite + 1)
    assert.equal(listing.lines[0], formatEntryLine(history.find(total - HISTORY_DISPLAY_LIMIT + 1)));
    assert.equal(listing.lines[HISTORY_DISPLAY_LIMIT - 1], formatEntryLine(history.find(total)));
    assert.equal(listing.lines.at(-1), `Total de cálculos registados nesta sessão: ${total} (a mostrar os ${HISTORY_DISPLAY_LIMIT} mais recentes).`);
  });

  it('lista todos os registos quando o número é igual ao limite, sem indicação de omissão', () => {
    const history = historyWith(HISTORY_DISPLAY_LIMIT);

    const listing = history.formatList();

    assert.equal(listing.truncated, false);
    assert.equal(listing.shown, HISTORY_DISPLAY_LIMIT);
    assert.equal(listing.lines.length, HISTORY_DISPLAY_LIMIT);
    assert.doesNotMatch(listing.lines.join('\n'), /Total de cálculos|mais recentes/);
  });

  it('lista todos os registos quando o número é inferior ao limite, sem indicação de omissão', () => {
    const history = historyWith(2);

    const listing = history.formatList();

    assert.equal(listing.truncated, false);
    assert.equal(listing.total, 2);
    assert.equal(listing.lines.length, 2);
    assert.doesNotMatch(listing.lines.join('\n'), /Total de cálculos|mais recentes/);
  });

  it('rejeita limites de apresentação inválidos como erro de programação', () => {
    const history = historyWith(1);

    for (const invalid of [0, -1, 1.5, Number.NaN]) {
      assert.throws(() => history.formatList(invalid), RangeError);
    }
  });
});

describe('CalculationHistory — consulta por posição', () => {
  it('devolve expressão e resultado do registo pedido', () => {
    const history = historyWith(3);

    const result = history.formatEntry(2);

    assert.equal(result.ok, true);
    assert.deepEqual(result.lines, ['2. 2 + 1 = 3']);
    assert.deepEqual(result.entry, { position: 2, expression: '2 + 1', result: '3' });
  });

  it('devolve mensagem de erro clara para posição inexistente', () => {
    const history = historyWith(2);

    const result = history.formatEntry(7);

    assert.equal(result.ok, false);
    assert.deepEqual(result.lines, [unknownPositionMessage(7, 2)]);
  });

  it('não altera nem consome registos ao consultar', () => {
    const history = historyWith(4);
    const before = history.entries();

    history.formatList(2);
    history.formatEntry(1);
    history.formatEntry(99);

    assert.deepEqual(history.entries(), before);
    assert.equal(history.size, 4);
  });
});
