import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { CalculatorSession } from '../src/application/calculatorSession.js';
import { DEFAULT_HISTORY_LIMIT, EMPTY_HISTORY_MESSAGE } from '../src/application/historyView.js';

function text(outcome: { lines: readonly string[] }): string {
  return outcome.lines.join('\n');
}

describe('CalculatorSession - registo de cálculos', () => {
  it('regista expressão, resultado e posição sem alterar a saída normal', () => {
    const session = new CalculatorSession();

    const outcome = session.submit('2 + 2');

    assert.equal(outcome.type, 'result');
    assert.deepEqual(outcome.lines, ['4']);
    assert.equal(session.historySize, 1);
    assert.deepEqual(session.recordAt(1), { position: 1, expression: '2 + 2', result: 4 });
    assert.deepEqual(session.lastResult, { position: 1, expression: '2 + 2', result: 4 });
  });

  it('não regista cálculos inválidos nem altera o último resultado', () => {
    const session = new CalculatorSession();
    session.submit('2 + 2');

    const outcome = session.submit('2 +');

    assert.equal(outcome.type, 'error');
    assert.equal(session.historySize, 1);
    assert.equal(session.lastResult?.position, 1);
  });
});

describe('CalculatorSession - comando de consulta de histórico', () => {
  it('lista os registos por ordem cronológica com posição, expressão e resultado', () => {
    const session = new CalculatorSession();
    session.submit('7 / 2');
    session.submit('3 + 1');

    const outcome = session.submit('history');

    assert.equal(outcome.type, 'history');
    assert.deepEqual(outcome.lines, [
      'Histórico da sessão (2 registo(s)):',
      '#1  7 / 2 = 3.5',
      '#2  3 + 1 = 4',
    ]);
  });

  it('não cria novos registos nem altera o último resultado', () => {
    const session = new CalculatorSession();
    session.submit('2 + 2');
    session.submit('1 / 4');
    const lastBefore = session.lastResult;

    const outcome = session.submit('history');

    assert.equal(outcome.type, 'history');
    assert.equal(session.historySize, 2);
    assert.deepEqual(session.lastResult, lastBefore);
  });

  it('não avalia o comando como expressão de cálculo', () => {
    const session = new CalculatorSession();

    const outcome = session.submit('history');

    assert.notEqual(outcome.type, 'error');
    assert.equal(outcome.type, 'history');
    assert.ok(!text(outcome).includes('Erro:'));
    assert.equal(session.historySize, 0);
  });

  it('apresenta mensagem explícita quando o histórico está vazio e mantém a sessão utilizável', () => {
    const session = new CalculatorSession();

    const outcome = session.submit('history');

    assert.equal(outcome.type, 'history');
    assert.deepEqual(outcome.lines, [EMPTY_HISTORY_MESSAGE]);
    assert.equal(session.historySize, 0);

    assert.deepEqual(session.submit('1 + 1').lines, ['2']);
  });

  it('limita a listagem aos registos mais recentes e indica o total', () => {
    const session = new CalculatorSession({ historyLimit: 3 });

    for (const expression of ['1 + 1', '2 + 2', '3 + 3', '4 + 4', '5 + 5']) {
      session.submit(expression);
    }

    const outcome = session.submit('history');

    assert.equal(outcome.type, 'history');
    assert.deepEqual(outcome.lines, [
      'Histórico da sessão (5 registo(s), a mostrar os 3 mais recentes):',
      '#3  3 + 3 = 6',
      '#4  4 + 4 = 8',
      '#5  5 + 5 = 10',
    ]);
  });

  it('usa um limite de apresentação predefinido', () => {
    const session = new CalculatorSession();

    for (let index = 1; index <= DEFAULT_HISTORY_LIMIT + 2; index += 1) {
      session.submit(`${index} + 0`);
    }

    const outcome = session.submit('history');

    assert.equal(outcome.lines.length, DEFAULT_HISTORY_LIMIT + 1);
    assert.ok(text(outcome).includes(`a mostrar os ${DEFAULT_HISTORY_LIMIT} mais recentes`));
    assert.ok(outcome.lines.at(-1)?.includes('12 + 0 = 12'));
  });
});

describe('CalculatorSession - consulta de uma posição do histórico', () => {
  it('mostra expressão e resultado do registo pedido sem alterar o estado', () => {
    const session = new CalculatorSession();
    session.submit('2 + 2');
    session.submit('1 / 4');
    const lastBefore = session.lastResult;

    const outcome = session.submit('history 1');

    assert.equal(outcome.type, 'historyEntry');
    assert.deepEqual(outcome.lines, ['#1  2 + 2 = 4']);
    assert.equal(session.historySize, 2);
    assert.deepEqual(session.lastResult, lastBefore);
  });

  it('devolve erro claro para uma posição inexistente sem alterar o estado', () => {
    const session = new CalculatorSession();
    session.submit('2 + 2');
    const lastBefore = session.lastResult;

    const outcome = session.submit('history 9');

    assert.equal(outcome.type, 'error');
    assert.match(text(outcome), /Não existe registo na posição 9/);
    assert.equal(session.historySize, 1);
    assert.deepEqual(session.lastResult, lastBefore);
  });

  it('devolve erro claro para uma posição inexistente em histórico vazio', () => {
    const session = new CalculatorSession();

    const outcome = session.submit('history 1');

    assert.equal(outcome.type, 'error');
    assert.equal(outcome.lines.join(' '), 'Não existe registo na posição 1: o histórico da sessão está vazio.');
  });

  it('devolve erro para um argumento de posição inválido', () => {
    const session = new CalculatorSession();
    session.submit('2 + 2');

    const outcome = session.submit('history abc');

    assert.equal(outcome.type, 'error');
    assert.match(text(outcome), /Posição inválida "abc"/);
    assert.equal(session.historySize, 1);
  });
});

describe('CalculatorSession - âmbito da sessão', () => {
  it('inicia uma nova sessão com histórico vazio', () => {
    const previous = new CalculatorSession();
    previous.submit('2 + 2');

    const session = new CalculatorSession();

    assert.equal(session.historySize, 0);
    assert.deepEqual(session.submit('history').lines, [EMPTY_HISTORY_MESSAGE]);
    assert.equal(previous.historySize, 1);
  });

  it('mantém o último resultado disponível depois de consultar o histórico', () => {
    const session = new CalculatorSession();
    session.submit('5 * 5');
    session.submit('history');
    session.submit('history 1');

    assert.deepEqual(session.lastResult, { position: 1, expression: '5 * 5', result: 25 });
    assert.equal(session.submit('quit').type, 'quit');
    assert.equal(session.historySize, 1);
  });
});
