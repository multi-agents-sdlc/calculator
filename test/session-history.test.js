import test from 'node:test';
import assert from 'node:assert/strict';

import { EMPTY_HISTORY_MESSAGE } from '../src/history-format.js';
import { HELP_TEXT, HISTORY_USAGE_MESSAGE, createSession } from '../src/session.js';

function dataLines(output) {
  return output.split('\n').filter((line) => /^\s*\d+\s/.test(line));
}

function rowIndex(line) {
  return Number(line.trimStart().split(/\s+/)[0]);
}

/** Expressão aritmética válida com exactamente 200 caracteres. */
const LONG_EXPRESSION = `11${'+1'.repeat(99)}`;

test('registar cálculos bem-sucedidos com expressão submetida, resultado e ordem cronológica', () => {
  const session = createSession();

  const first = session.run('2+3');
  assert.equal(first.output, '5');
  assert.equal(first.exitCode, 0);

  const second = session.run(' 7 * 6 ');
  assert.equal(second.output, '42');

  const entries = session.history.all();
  assert.equal(entries.length, 2);
  assert.deepEqual(
    entries.map((entry) => ({ ...entry })),
    [
      { index: 1, expression: '2+3', result: '5' },
      { index: 2, expression: '7 * 6', result: '42' },
    ],
  );
});

test('listar o histórico em ordem cronológica crescente a partir de 1', () => {
  const session = createSession();
  session.run('2+3');
  session.run('4*4');

  const result = session.run('history');
  const rows = dataLines(result.output);

  assert.equal(result.exitCode, 0);
  assert.deepEqual(rows.map(rowIndex), [1, 2]);
  assert.match(result.output, /2\+3/);
  assert.match(result.output, /4\*4/);
});

test('apresentar mensagem própria e saída 0 quando o histórico está vazio', () => {
  const session = createSession();
  const result = session.run('history');

  assert.equal(result.output, EMPTY_HISTORY_MESSAGE);
  assert.equal(result.exitCode, 0);
});

test('limitar a listagem sem argumentos às 20 entradas mais recentes', () => {
  const session = createSession();
  for (let i = 1; i <= 25; i += 1) session.run(`1+${i}`);

  const result = session.run('history');
  const rows = dataLines(result.output);

  assert.equal(rows.length, 20);
  assert.equal(rowIndex(rows[0]), 6);
  assert.equal(rowIndex(rows[rows.length - 1]), 25);
  assert.match(result.output, /5 entradas anteriores não apresentadas/);
});

test('apresentar apenas as N entradas mais recentes com a numeração original', () => {
  const session = createSession();
  session.run('1+1');
  session.run('2+2');
  session.run('3+3');
  session.run('4+4');

  const result = session.run('history 3');
  const rows = dataLines(result.output);

  assert.equal(result.exitCode, 0);
  assert.deepEqual(rows.map(rowIndex), [2, 3, 4]);
});

test('não registar cálculos com erro nem corromper o histórico existente', () => {
  const session = createSession();
  session.run('2+3');

  const syntaxError = session.run('2+*3');
  assert.equal(syntaxError.exitCode, 1);
  assert.match(syntaxError.output, /^Erro: /);

  const divisionByZero = session.run('1/0');
  assert.equal(divisionByZero.exitCode, 1);
  assert.match(divisionByZero.output, /divisão por zero/);

  const entries = session.history.all();
  assert.equal(entries.length, 1);
  assert.deepEqual({ ...entries[0] }, { index: 1, expression: '2+3', result: '5' });
});

test('não registar comandos de consulta nem de ajuda no histórico de cálculos', () => {
  const session = createSession();
  session.run('2+3');
  session.run('history');
  session.run('history 1');
  session.run('help');
  session.run('history');

  assert.equal(session.history.size, 1);
  assert.deepEqual({ ...session.history.all()[0] }, { index: 1, expression: '2+3', result: '5' });
});

test('reutilizar a formatação numérica da resposta imediata no histórico', () => {
  const session = createSession();

  const decimal = session.run('10/4');
  const repeating = session.run('1/3');
  const history = session.run('history');

  assert.equal(decimal.output, '2.5');
  assert.equal(repeating.output, '0.333333333333');
  assert.match(history.output, /2\.5/);
  assert.match(history.output, /0\.333333333333/);
  assert.equal(session.history.all()[1].result, repeating.output);
});

test('apresentar o resultado guardado sem recalcular a expressão', () => {
  const session = createSession();
  session.history.add({ expression: 'expressão-não-avaliável', result: '42' });

  const result = session.run('history');

  assert.equal(result.exitCode, 0);
  assert.match(result.output, /expressão-não-avaliável/);
  assert.match(result.output, /42/);
});

test('manter a expressão completa em memória após ser truncada na listagem', () => {
  assert.equal(LONG_EXPRESSION.length, 200);

  const session = createSession();
  const immediate = session.run(LONG_EXPRESSION);
  assert.equal(immediate.output, '110', 'a expressão submetida deve ser avaliada com sucesso');

  const history = session.run('history');

  assert.ok(history.output.includes('…'), 'a expressão deve ser truncada na apresentação');
  assert.ok(!history.output.includes(LONG_EXPRESSION));

  const entry = session.history.all()[0];
  assert.equal(entry.expression, LONG_EXPRESSION, 'o histórico em memória mantém o texto completo');
  assert.equal(entry.expression.length, 200);
});

test('rejeitar argumentos que não sejam inteiros positivos', () => {
  for (const argument of ['abc', '-1', '0', '1.5']) {
    const session = createSession();
    session.run('2+3');

    const result = session.run(`history ${argument}`);

    assert.notEqual(result.exitCode, 0, `"history ${argument}" deve falhar`);
    assert.equal(result.output, HISTORY_USAGE_MESSAGE);
    assert.equal(session.history.size, 1);
  }
});

test('rejeitar history com argumentos a mais', () => {
  const session = createSession();
  session.run('2+3');

  const result = session.run('history 1 2');

  assert.notEqual(result.exitCode, 0);
  assert.equal(result.output, HISTORY_USAGE_MESSAGE);
  assert.equal(session.history.size, 1);
});

test('começar com o histórico vazio em cada nova sessão', () => {
  const first = createSession();
  first.run('2+3');
  assert.equal(first.history.size, 1);

  const second = createSession();
  assert.equal(second.history.size, 0);
  assert.equal(second.run('history').output, EMPTY_HISTORY_MESSAGE);
});

test('expor a ajuda e terminar a sessão com exit', () => {
  const session = createSession();

  const help = session.run('help');
  assert.equal(help.exitCode, 0);
  assert.equal(help.output, HELP_TEXT);

  const exit = session.run('exit');
  assert.equal(exit.exitCode, 0);
  assert.equal(exit.done, true);
});
