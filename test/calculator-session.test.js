import assert from 'node:assert/strict';
import test from 'node:test';
import { createCalculatorSession } from '../src/application/calculator-session.js';
import { EMPTY_HISTORY_MESSAGE, HISTORY_USAGE_MESSAGE } from '../src/application/history-command.js';

test('um cálculo com sucesso é registado com expressão, resultado e posição', () => {
  const session = createCalculatorSession();

  const outcome = session.execute('2+3');

  assert.deepEqual(outcome.output, ['5']);
  assert.equal(outcome.exitCode, 0);
  assert.deepEqual(session.historyRepository.list(), [
    { position: 1, expression: '2+3', result: '5' }
  ]);
});

test('a expressão registada preserva o texto submetido (espaços internos incluídos)', () => {
  const session = createCalculatorSession();
  session.execute('  2 + 3 * 4  ');

  assert.equal(session.historyRepository.list()[0].expression, '2 + 3 * 4');
  assert.equal(session.historyRepository.list()[0].result, '14');
});

test('history na sessão vazia devolve a mensagem própria com código 0', () => {
  const session = createCalculatorSession();
  assert.deepEqual(session.execute('history'), { output: [EMPTY_HISTORY_MESSAGE], exitCode: 0 });
});

test('history lista os cálculos da sessão por ordem crescente', () => {
  const session = createCalculatorSession();
  session.execute('2+3');
  session.execute('7*6');

  assert.deepEqual(session.execute('history'), {
    output: ['1: 2+3 = 5', '2: 7*6 = 42'],
    exitCode: 0
  });
});

test('history N devolve as N entradas mais recentes com numeração original', () => {
  const session = createCalculatorSession();
  session.execute('1+1');
  session.execute('2+2');
  session.execute('3+3');

  assert.deepEqual(session.execute('history 2'), {
    output: ['2: 2+2 = 4', '3: 3+3 = 6'],
    exitCode: 0
  });
});

test('uma expressão com erro não é registada e mantém o histórico íntegro', () => {
  const session = createCalculatorSession();
  session.execute('2+3');
  const before = session.historyRepository.list();

  const syntaxError = session.execute('2+');
  const divisionError = session.execute('5/0');

  assert.equal(syntaxError.exitCode, 1);
  assert.match(syntaxError.output[0], /^Erro: /);
  assert.equal(divisionError.exitCode, 1);
  assert.match(divisionError.output[0], /^Erro: /);
  assert.deepEqual(session.historyRepository.list(), before);
  assert.equal(session.historyRepository.size(), 1);
});

test('os comandos de consulta não são adicionados ao histórico de cálculos', () => {
  const session = createCalculatorSession();
  session.execute('2+3');
  session.execute('history');
  session.execute('history 1');
  session.execute('help');

  assert.deepEqual(
    session.historyRepository.list().map((entry) => entry.expression),
    ['2+3']
  );
  assert.equal(session.historyRepository.size(), 1);
});

test('um comando desconhecido não é registado no histórico', () => {
  const session = createCalculatorSession();
  const outcome = session.execute('historico');

  assert.equal(outcome.exitCode, 1);
  assert.match(outcome.output[0], /Comando desconhecido/);
  assert.equal(session.historyRepository.size(), 0);
});

test('history com argumento inválido devolve erro sem alterar o histórico', () => {
  const session = createCalculatorSession();
  session.execute('2+3');
  const before = session.historyRepository.list();

  for (const argument of ['abc', '-1', '0']) {
    const outcome = session.execute(`history ${argument}`);
    assert.deepEqual(outcome, { output: [HISTORY_USAGE_MESSAGE], exitCode: 2 }, `argumento: ${argument}`);
  }

  assert.deepEqual(session.historyRepository.list(), before);
});

test('linhas vazias não são registadas', () => {
  const session = createCalculatorSession();
  assert.deepEqual(session.execute('   '), { output: [], exitCode: 0 });
  assert.equal(session.historyRepository.size(), 0);
});

test('sessões distintas não partilham histórico (isolamento em memória)', () => {
  const firstSession = createCalculatorSession();
  firstSession.execute('2+3');
  firstSession.execute('4*5');
  firstSession.execute('6+7');

  const secondSession = createCalculatorSession();

  assert.equal(firstSession.historyRepository.size(), 3);
  assert.deepEqual(secondSession.execute('history'), { output: [EMPTY_HISTORY_MESSAGE], exitCode: 0 });
});

test('exit e quit sinalizam o fim da sessão sem registar nada', () => {
  const session = createCalculatorSession();
  assert.deepEqual(session.execute('exit'), { output: [], exitCode: 0, shouldExit: true });
  assert.deepEqual(session.execute('quit'), { output: [], exitCode: 0, shouldExit: true });
  assert.equal(session.historyRepository.size(), 0);
});
