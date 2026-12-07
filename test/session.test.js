import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CalculationSession, INVALID_POSITION_MESSAGE } from '../src/session.js';
import { EMPTY_HISTORY_MESSAGE, HISTORY_DISPLAY_LIMIT } from '../src/history.js';

/**
 * @param {CalculationSession} session
 * @param {number} count
 */
function runCalculations(session, count) {
  for (let index = 1; index <= count; index += 1) {
    const outcome = session.execute(`${index}+${index}`);
    assert.equal(outcome.ok, true);
  }
}

describe('CalculationSession — registo de cálculos', () => {
  it('regista o cálculo com posição sem alterar o formato de saída', () => {
    const session = new CalculationSession();

    const outcome = session.execute('2 + 2');

    assert.equal(outcome.kind, 'result');
    assert.deepEqual(outcome.lines, ['2 + 2 = 4']);
    assert.equal(session.lastResult, '4');
    assert.deepEqual(session.history.entries(), [
      { position: 1, expression: '2 + 2', result: '4' },
    ]);
  });

  it('não regista cálculos que falham nem altera o último resultado', () => {
    const session = new CalculationSession();
    session.execute('8/2');

    const outcome = session.execute('1/0');

    assert.equal(outcome.ok, false);
    assert.match(outcome.lines[0], /^Erro: divisão por zero\.$/);
    assert.equal(session.history.size, 1);
    assert.equal(session.lastResult, '4');
  });
});

describe('CalculationSession — histórico vazio', () => {
  it('imprime mensagem explícita e mantém a sessão utilizável', () => {
    const session = new CalculationSession();

    const empty = session.execute('/history');

    assert.equal(empty.kind, 'history-list');
    assert.equal(empty.ok, true);
    assert.deepEqual(empty.lines, [EMPTY_HISTORY_MESSAGE]);

    const calculation = session.execute('5*5');
    assert.equal(calculation.ok, true);
    assert.deepEqual(calculation.lines, ['5*5 = 25']);
    assert.equal(session.history.size, 1);
  });
});

describe('CalculationSession — limite de apresentação', () => {
  it('lista os registos mais recentes até ao limite e indica o total', () => {
    const session = new CalculationSession();
    const total = HISTORY_DISPLAY_LIMIT + 2;
    runCalculations(session, total);

    const outcome = session.execute('/history');

    assert.equal(outcome.kind, 'history-list');
    assert.equal(outcome.lines.length, HISTORY_DISPLAY_LIMIT + 1);
    assert.equal(outcome.lines[0], `${total - HISTORY_DISPLAY_LIMIT + 1}. ${total - HISTORY_DISPLAY_LIMIT + 1}+${total - HISTORY_DISPLAY_LIMIT + 1} = ${(total - HISTORY_DISPLAY_LIMIT + 1) * 2}`);
    assert.equal(
      outcome.lines.at(-1),
      `Total de cálculos registados nesta sessão: ${total} (a mostrar os ${HISTORY_DISPLAY_LIMIT} mais recentes).`,
    );
  });

  it('lista todos os registos até ao limite e não indica omissão', () => {
    const session = new CalculationSession();
    runCalculations(session, HISTORY_DISPLAY_LIMIT);

    const outcome = session.execute('/history');

    assert.equal(outcome.lines.length, HISTORY_DISPLAY_LIMIT);
    assert.doesNotMatch(outcome.lines.join('\n'), /Total de cálculos registados nesta sessão/);
  });

  it('lista todos os registos abaixo do limite e não indica omissão', () => {
    const session = new CalculationSession();
    runCalculations(session, 2);

    const outcome = session.execute('/history');

    assert.deepEqual(outcome.lines, ['1. 1+1 = 2', '2. 2+2 = 4']);
    assert.doesNotMatch(outcome.lines.join('\n'), /Total de cálculos registados nesta sessão/);
  });
});

describe('CalculationSession — consulta por posição', () => {
  it('apresenta expressão e resultado da posição pedida sem alterar o estado', () => {
    const session = new CalculationSession();
    runCalculations(session, 3);
    const before = session.history.entries();

    const outcome = session.execute('/history 2');

    assert.equal(outcome.kind, 'history-entry');
    assert.deepEqual(outcome.lines, ['2. 2+2 = 4']);
    assert.equal(session.lastResult, '6');
    assert.deepEqual(session.history.entries(), before);
  });

  it('devolve erro claro para posição inexistente sem alterar histórico nem último resultado', () => {
    const session = new CalculationSession();
    runCalculations(session, 2);
    const before = session.history.entries();

    const outcome = session.execute('/history 9');

    assert.equal(outcome.kind, 'history-error');
    assert.equal(outcome.ok, false);
    assert.match(outcome.lines[0], /não existe registo na posição 9/);
    assert.equal(session.lastResult, '4');
    assert.deepEqual(session.history.entries(), before);

    assert.equal(session.execute('3+3').ok, true);
    assert.equal(session.history.size, 3);
  });

  it('devolve erro claro para posições inválidas', () => {
    const session = new CalculationSession();
    runCalculations(session, 1);

    for (const argument of ['abc', '-1', '1.5', '2 3']) {
      const outcome = session.execute(`/history ${argument}`);
      assert.equal(outcome.kind, 'history-error');
      assert.deepEqual(outcome.lines, [INVALID_POSITION_MESSAGE]);
    }

    assert.equal(session.history.size, 1);
    assert.equal(session.lastResult, '2');
  });
});

describe('CalculationSession — âmbito da sessão', () => {
  it('não persiste registos entre sessões', () => {
    const first = new CalculationSession();
    runCalculations(first, 3);
    assert.equal(first.history.size, 3);

    const second = new CalculationSession();

    const outcome = second.execute('/history');

    assert.deepEqual(outcome.lines, [EMPTY_HISTORY_MESSAGE]);
    assert.equal(second.history.size, 0);
    assert.equal(second.lastResult, null);
  });

  it('mantém os registos inalterados após consultas de fronteira', () => {
    const session = new CalculationSession();
    runCalculations(session, HISTORY_DISPLAY_LIMIT + 3);
    const before = session.history.entries();

    session.execute('/history');
    session.execute('/history 1');
    session.execute('/history 999');
    session.execute('/history x');

    assert.deepEqual(session.history.entries(), before);
    assert.equal(session.execute('1+1').ok, true);
    assert.equal(session.history.size, before.length + 1);
  });
});
