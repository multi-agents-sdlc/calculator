import assert from 'node:assert/strict';
import test from 'node:test';

import { History } from '../src/history.js';
import { evaluate, formatNumber } from '../src/evaluator.js';
import { EMPTY_HISTORY_MESSAGE, createSession } from '../src/session.js';

test('um cálculo válido é registado com expressão, resultado e posição, mantendo a saída igual', () => {
  const session = createSession();

  const outcome = session.handle('2 + 3 * 4');

  assert.equal(outcome.ok, true);
  assert.equal(outcome.kind, 'result');
  // A saída no terminal é exatamente a mesma que a formatação do cálculo produz.
  assert.equal(outcome.output, formatNumber(evaluate('2 + 3 * 4')));
  assert.equal(outcome.output, '14');

  assert.equal(session.history.size, 1);
  assert.deepEqual(session.history.entries(), [{ position: 1, expression: '2 + 3 * 4', result: '14' }]);
  assert.equal(session.lastResult, '14');
});

test('a quarta execução recebe a posição seguinte e as anteriores permanecem inalteradas', () => {
  const session = createSession();

  session.handle('1+1');
  session.handle('2+2');
  session.handle('3+3');
  const firstThree = session.history.entries();

  const outcome = session.handle('4+4');

  assert.equal(outcome.output, '8');
  assert.equal(session.history.size, 4);
  assert.deepEqual(session.history.entries().slice(0, 3), firstThree);
  assert.equal(session.history.entries().at(-1)?.position, 4);
});

test('uma nova sessão começa com histórico vazio e a primeira posição volta a ser 1', () => {
  const firstSession = createSession();
  firstSession.handle('7*6');
  firstSession.handle('1-1');
  assert.equal(firstSession.history.size, 2);

  // A sessão termina: o registo é descartado com ela.
  const secondSession = createSession();

  assert.equal(secondSession.history.size, 0);
  assert.equal(secondSession.lastResult, null);
  assert.equal(secondSession.handle(':history').output, EMPTY_HISTORY_MESSAGE);

  secondSession.handle('5+5');

  assert.equal(secondSession.history.size, 1);
  assert.deepEqual(secondSession.history.entries(), [{ position: 1, expression: '5+5', result: '10' }]);
});

test('o comando de histórico devolve mensagem explícita quando não há registos e a sessão continua utilizável', () => {
  const session = createSession();

  const empty = session.handle(':history');

  assert.equal(empty.ok, true);
  assert.equal(empty.kind, 'history');
  assert.equal(empty.output, EMPTY_HISTORY_MESSAGE);

  const calculation = session.handle('9-4');

  assert.equal(calculation.ok, true);
  assert.equal(calculation.output, '5');
  assert.equal(session.history.size, 1);
});

test('o histórico é apresentado por ordem cronológica com posição, expressão e resultado', () => {
  const session = createSession();

  session.handle('1+1');
  session.handle('2*2');
  session.handle('3-3');

  const outcome = session.handle(':history');
  const lines = outcome.output.split('\n');

  assert.equal(outcome.kind, 'history');
  assert.deepEqual(lines, [
    'Histórico (3 registo(s)):',
    '  #1  1+1 = 2',
    '  #2  2*2 = 4',
    '  #3  3-3 = 0',
  ]);
});

test('acima do limite de apresentação são listados os mais recentes e é indicado o total', () => {
  const session = createSession({ historyLimit: 3 });

  for (let index = 1; index <= 5; index += 1) {
    session.handle(`${index}+0`);
  }

  const outcome = session.handle(':history');
  const lines = outcome.output.split('\n');

  assert.equal(outcome.ok, true);
  assert.equal(lines[0], 'Histórico (últimos 3 de 5 registos):');
  assert.deepEqual(lines.slice(1), ['  #3  3+0 = 3', '  #4  4+0 = 4', '  #5  5+0 = 5']);
});

test('o limite por omissão da consulta é 10 registos', () => {
  const session = createSession();

  for (let index = 1; index <= 12; index += 1) {
    session.handle(`${index}*1`);
  }

  const lines = session.handle(':history').output.split('\n');

  assert.equal(lines[0], 'Histórico (últimos 10 de 12 registos):');
  assert.equal(lines[1], '  #3  3*1 = 3');
  assert.equal(lines.at(-1), '  #12  12*1 = 12');
});

test('consultar uma posição existente mostra expressão e resultado sem alterar o estado da sessão', () => {
  const session = createSession();

  session.handle('6*7');
  session.handle('8+1');

  const snapshot = session.history.entries();
  const lastResultBefore = session.lastResult;

  const outcome = session.handle(':show 1');

  assert.equal(outcome.ok, true);
  assert.equal(outcome.kind, 'entry');
  assert.equal(outcome.output, 'Posição: 1\nExpressão: 6*7\nResultado: 42');
  assert.deepEqual(session.history.entries(), snapshot);
  assert.equal(session.lastResult, lastResultBefore);
});

test('consultar uma posição inexistente devolve erro claro e não altera histórico nem último resultado', () => {
  const session = createSession();

  session.handle('6*7');
  session.handle('8+1');

  const snapshot = session.history.entries();
  const lastResultBefore = session.lastResult;

  const outcome = session.handle(':show 99');

  assert.equal(outcome.ok, false);
  assert.equal(outcome.kind, 'error');
  assert.match(outcome.output, /não existe registo na posição 99/);
  assert.match(outcome.output, /2 registo\(s\)/);
  assert.deepEqual(session.history.entries(), snapshot);
  assert.equal(session.lastResult, lastResultBefore);
});

test('posições de consulta inválidas devolvem erro sem alterar o estado', () => {
  const session = createSession();
  session.handle('1+1');

  const snapshot = session.history.entries();

  assert.equal(session.handle(':show').ok, false);
  assert.equal(session.handle(':show abc').ok, false);
  assert.equal(session.handle(':show 0').ok, false);
  assert.deepEqual(session.history.entries(), snapshot);
});

test('um cálculo inválido devolve erro e não cria registo', () => {
  const session = createSession();

  const outcome = session.handle('1/0');

  assert.equal(outcome.ok, false);
  assert.match(outcome.output, /^Erro: /);
  assert.equal(session.history.size, 0);
  assert.equal(session.lastResult, null);
});

test('uma falha inesperada ao escrever o registo não altera o resultado apresentado', () => {
  /** @type {History} */
  const brokenHistory = new History();
  brokenHistory.append = () => {
    throw new Error('falha inesperada ao registar');
  };

  const session = createSession({ history: brokenHistory });

  const outcome = session.handle('2+2');

  assert.equal(outcome.ok, true);
  assert.equal(outcome.kind, 'result');
  assert.equal(outcome.output, '4');
  assert.equal(session.lastResult, '4');
});

test('a saída de um cálculo não depende do registo (comparação com sessão sem histórico funcional)', () => {
  const working = createSession();
  /** @type {History} */
  const brokenHistory = new History();
  brokenHistory.append = () => {
    throw new Error('sem registo');
  };
  const broken = createSession({ history: brokenHistory });

  for (const expression of ['2+2', '0.1+0.2', '10/4', '-3^2', '(1+2)*3']) {
    assert.equal(working.handle(expression).output, broken.handle(expression).output);
    assert.equal(working.handle(expression).output, formatNumber(evaluate(expression)));
  }
});

test('comandos desconhecidos devolvem erro sem registar cálculos', () => {
  const session = createSession();

  const outcome = session.handle(':dunno');

  assert.equal(outcome.ok, false);
  assert.match(outcome.output, /comando desconhecido/);
  assert.equal(session.history.size, 0);
});

test('linhas vazias são ignoradas', () => {
  const session = createSession();

  assert.deepEqual(session.handle('   '), { ok: true, kind: 'empty', output: '' });
  assert.equal(session.history.size, 0);
});

test('o comando de ajuda e de saída estão disponíveis', () => {
  const session = createSession();

  assert.match(session.handle(':help').output, /:history/);
  assert.equal(session.handle(':quit').kind, 'quit');
});
