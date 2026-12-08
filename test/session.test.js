import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DIVISION_BY_ZERO_MESSAGE, INVALID_EXPRESSION_MESSAGE, evaluate } from '../src/evaluator.js';
import { CalculatorSession, HELP_LINES, HISTORY_USAGE_MESSAGE } from '../src/session.js';

/**
 * @param {CalculatorSession} session
 * @param {string[]} lines
 */
function submitAll(session, lines) {
  return lines.map((line) => session.submit(line));
}

/**
 * @param {number} count
 */
function fill(session, count) {
  for (let i = 1; i <= count; i += 1) {
    session.submit(`${i}+0`);
  }
}

test('expressão válida é avaliada e registada no histórico', () => {
  const session = new CalculatorSession();
  const result = session.submit('2+3');

  assert.deepEqual(result.lines, ['5']);
  assert.equal(result.exitCode, 0);
  assert.equal(session.history.size, 1);
  assert.deepEqual(session.history.entries(), [{ index: 1, expression: '2+3', result: '5' }]);
});

test('history lista os cálculos por ordem cronológica numerados a partir de 1', () => {
  const session = new CalculatorSession();
  submitAll(session, ['2+3', '4*5', '10/4']);

  const result = session.submit('history');
  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.lines, ['1: 2+3 = 5', '2: 4*5 = 20', '3: 10/4 = 2.5']);
});

test('history sem argumentos mostra as 20 entradas mais recentes e avisa das anteriores', () => {
  const session = new CalculatorSession();
  fill(session, 50);

  const result = session.submit('history');
  assert.equal(result.exitCode, 0);
  assert.equal(result.lines.length, 21);
  assert.match(result.lines[0], /30 entradas anteriores não apresentadas/);
  assert.equal(result.lines[1], '31: 31+0 = 31');
  assert.equal(result.lines.at(-1), '50: 50+0 = 50');
});

test('history N mostra apenas as N entradas mais recentes com numeração original', () => {
  const session = new CalculatorSession();
  fill(session, 10);

  const result = session.submit('history 3');
  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.lines, ['8: 8+0 = 8', '9: 9+0 = 9', '10: 10+0 = 10']);
});

test('history N maior que o histórico mostra tudo sem aviso', () => {
  const session = new CalculatorSession();
  fill(session, 3);

  const result = session.submit('history 10');
  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.lines, ['1: 1+0 = 1', '2: 2+0 = 2', '3: 3+0 = 3']);
});

test('sessão sem cálculos devolve a mensagem própria e código de saída 0', () => {
  const session = new CalculatorSession();
  const result = session.submit('history');

  assert.deepEqual(result.lines, ['Sem cálculos registados nesta sessão.']);
  assert.equal(result.exitCode, 0);
});

test('expressões com erro não entram no histórico nem o corrompem', () => {
  const session = new CalculatorSession();
  session.submit('2+3');

  const syntaxError = session.submit('2++');
  const divisionByZero = session.submit('8/0');

  assert.deepEqual(syntaxError.lines, [INVALID_EXPRESSION_MESSAGE]);
  assert.deepEqual(divisionByZero.lines, [DIVISION_BY_ZERO_MESSAGE]);
  assert.equal(syntaxError.exitCode, 1);
  assert.equal(divisionByZero.exitCode, 1);
  assert.equal(session.history.size, 1);

  const listing = session.submit('history');
  assert.deepEqual(listing.lines, ['1: 2+3 = 5']);
});

test('comandos de consulta e de ajuda não são registados no histórico', () => {
  const session = new CalculatorSession();
  session.submit('2+3');
  session.submit('history');
  session.submit('history 1');
  session.submit('help');

  assert.deepEqual(
    session.history.entries().map((entry) => entry.expression),
    ['2+3'],
  );
});

test('duas consultas seguidas devolvem o mesmo conteúdo', () => {
  const session = new CalculatorSession();
  fill(session, 5);

  const first = session.submit('history');
  const second = session.submit('history');
  assert.deepEqual(second.lines, first.lines);
});

test('expressões do histórico não são recalculadas', () => {
  const session = new CalculatorSession();
  const calculated = session.submit('1/3');
  const listing = session.submit('history');

  assert.deepEqual(listing.lines, [`1: 1/3 = ${calculated.lines[0]}`]);
  assert.equal(session.history.entries()[0].result, calculated.lines[0]);
});

test('argumentos inválidos de history produzem erro de utilização sem alterar o histórico', () => {
  const session = new CalculatorSession();
  fill(session, 2);
  const before = session.history.entries();

  for (const arg of ['abc', '-1', '0', '1.5', '3 4']) {
    const result = session.submit(`history ${arg}`);
    assert.deepEqual(result.lines, [HISTORY_USAGE_MESSAGE], `argumento ${arg}`);
    assert.notEqual(result.exitCode, 0, `argumento ${arg}`);
    assert.equal(result.shouldExit, false);
  }

  assert.deepEqual(session.history.entries(), before);
});

test('linha vazia não produz saída nem registo', () => {
  const session = new CalculatorSession();
  const result = session.submit('   ');

  assert.deepEqual(result.lines, []);
  assert.equal(result.exitCode, 0);
  assert.equal(session.history.size, 0);
});

test('help lista comandos e não altera o histórico', () => {
  const session = new CalculatorSession();
  const result = session.submit('help');

  assert.deepEqual(result.lines, HELP_LINES);
  assert.equal(result.exitCode, 0);
  assert.equal(session.history.size, 0);
});

test('exit sinaliza fim da sessão', () => {
  const session = new CalculatorSession();
  const result = session.submit('exit');
  assert.equal(result.shouldExit, true);
  assert.equal(result.exitCode, 0);
});

test('nova sessão arranca com histórico vazio', () => {
  const previous = new CalculatorSession();
  fill(previous, 3);

  const fresh = new CalculatorSession();
  assert.equal(fresh.history.size, 0);
  assert.deepEqual(fresh.submit('history').lines, ['Sem cálculos registados nesta sessão.']);
});

test('avaliação suporta parênteses, decimais, unário e precedência', () => {
  assert.deepEqual(evaluate('(2+3)*4'), { ok: true, value: 20, text: '20' });
  assert.deepEqual(evaluate('-2+10'), { ok: true, value: 8, text: '8' });
  assert.deepEqual(evaluate('0.1+0.2'), { ok: true, value: 0.30000000000000004, text: '0.3' });
  assert.equal(evaluate('2+').ok, false);
  assert.equal(evaluate('').ok, false);
  assert.equal(evaluate('(2+3').ok, false);
  assert.equal(evaluate('10/0').message, DIVISION_BY_ZERO_MESSAGE);
});
