import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { EMPTY_HISTORY_MESSAGE, INVALID_HISTORY_COMMAND_MESSAGE } from '../src/calculator/historyReport.js';
import { CalculatorSession } from '../src/calculator/session.js';

/**
 * @param {CalculatorSession} session
 * @param {string[]} inputs
 */
function run(session, inputs) {
  return inputs.map((input) => session.execute(input));
}

describe('CalculatorSession — registo de cálculos', () => {
  it('mantém o formato de saída normal e registra expressão, resultado e posição', () => {
    const session = new CalculatorSession();

    const result = session.execute('1 + 2');

    assert.deepEqual(result, { ok: true, kind: 'calculation', lines: ['3'] });
    assert.equal(session.lastResult, 3);
    assert.deepEqual(session.history.list(), [
      { position: 1, expression: '1 + 2', result: 3 },
    ]);
  });

  it('não registra cálculos que falham e preserva o último resultado', () => {
    const session = new CalculatorSession();
    session.execute('2 * 3');

    const failure = session.execute('1 / 0');

    assert.equal(failure.ok, false);
    assert.equal(failure.kind, 'error');
    assert.equal(session.history.size, 1);
    assert.equal(session.lastResult, 6);
  });
});

describe('CalculatorSession — comando de histórico', () => {
  it('lista dois registos por ordem cronológica com posição, expressão e resultado', () => {
    const session = new CalculatorSession();
    run(session, ['1 + 2', '10 / 4']);

    const history = session.execute('history');

    assert.deepEqual(history, {
      ok: true,
      kind: 'history',
      lines: ['1: 1 + 2 = 3', '2: 10 / 4 = 2.5'],
    });
  });

  it('não cria registos nem altera o último resultado', () => {
    const session = new CalculatorSession();
    run(session, ['7 - 2', '4 * 2']);

    session.execute('history');
    session.execute('history 1');

    assert.equal(session.history.size, 2);
    assert.equal(session.lastResult, 8);
  });

  it('não avalia o texto do comando como expressão nem gera erro de sintaxe matemática', () => {
    const session = new CalculatorSession();
    session.execute('1 + 1');

    const result = session.execute('history');

    assert.equal(result.ok, true);
    assert.equal(result.lines.some((line) => /inválida|sintaxe|Carácter/i.test(line)), false);
  });

  it('apresenta os resultados no mesmo formato da saída normal (inteiro e decimal)', () => {
    const session = new CalculatorSession();

    const integer = session.execute('6 / 2');
    const decimal = session.execute('5 / 2');
    const history = session.execute('history');

    assert.deepEqual(integer.lines, ['3']);
    assert.deepEqual(decimal.lines, ['2.5']);
    assert.deepEqual(history.lines, ['1: 6 / 2 = 3', '2: 5 / 2 = 2.5']);
  });

  it('apresenta mensagem explícita de histórico vazio e mantém a sessão utilizável', () => {
    const session = new CalculatorSession();

    const empty = session.execute('history');

    assert.deepEqual(empty, { ok: true, kind: 'history', lines: [EMPTY_HISTORY_MESSAGE] });
    assert.equal(session.history.size, 0);
    assert.equal(session.lastResult, null);

    const after = session.execute('3 + 4');
    assert.deepEqual(after.lines, ['7']);
  });

  it('limita a listagem aos registos mais recentes e indica o total', () => {
    const session = new CalculatorSession({ historyLimit: 2 });
    run(session, ['1 + 1', '2 + 2', '3 + 3']);

    const history = session.execute('history');

    assert.deepEqual(history.lines, [
      '2: 2 + 2 = 4',
      '3: 3 + 3 = 6',
      'A mostrar os 2 registos mais recentes de 3 registos da sessão.',
    ]);
    assert.equal(session.history.size, 3);
  });

  it('consulta uma posição existente sem alterar o estado da sessão', () => {
    const session = new CalculatorSession();
    run(session, ['1 + 2', '2 * 3']);

    const lookup = session.execute('history 1');

    assert.deepEqual(lookup, { ok: true, kind: 'history', lines: ['1: 1 + 2 = 3'] });
    assert.equal(session.history.size, 2);
    assert.equal(session.lastResult, 6);
  });

  it('devolve erro claro para posição inexistente sem alterar histórico nem último resultado', () => {
    const session = new CalculatorSession();
    run(session, ['1 + 2', '2 * 3']);
    const before = session.history.list();

    const missing = session.execute('history 9');

    assert.equal(missing.ok, false);
    assert.match(missing.lines[0], /Posição 9 não existe no histórico/);
    assert.deepEqual(session.history.list(), before);
    assert.equal(session.lastResult, 6);
  });

  it('rejeita comando com posição não numérica sem criar registos', () => {
    const session = new CalculatorSession();
    session.execute('1 + 2');

    const invalid = session.execute('history abc');

    assert.equal(invalid.ok, false);
    assert.deepEqual(invalid.lines, [INVALID_HISTORY_COMMAND_MESSAGE]);
    assert.equal(session.history.size, 1);
  });

  it('aceita o comando em maiúsculas seguindo a convenção de parsing', () => {
    const session = new CalculatorSession();
    session.execute('9 - 4');

    const history = session.execute('HISTORY');

    assert.deepEqual(history.lines, ['1: 9 - 4 = 5']);
  });
});

describe('CalculatorSession — âmbito da sessão', () => {
  it('começa vazia numa nova sessão, sem persistência entre sessões', () => {
    const first = new CalculatorSession();
    run(first, ['1 + 1', '2 + 2']);
    assert.equal(first.history.size, 2);

    const second = new CalculatorSession();

    assert.equal(second.history.size, 0);
    assert.deepEqual(second.execute('history').lines, [EMPTY_HISTORY_MESSAGE]);
    assert.equal(second.lastResult, null);
  });
});
