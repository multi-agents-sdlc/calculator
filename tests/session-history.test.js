import test from 'node:test';
import assert from 'node:assert/strict';

import { EMPTY_HISTORY_MESSAGE, HISTORY_USAGE_MESSAGE, HISTORY_USAGE_EXIT_CODE } from '../src/history.js';
import { CalculatorSession } from '../src/session.js';

/** Corre uma linha e devolve stdout, stderr e código de saída. */
function run(session, line) {
  const result = session.execute(line);
  return { stdout: result.stdout, stderr: result.stderr, exitCode: result.exitCode, result };
}

/** Sessão com `count` cálculos registados: 1+0, 1+1, 1+2, ... */
function sessionWithEntries(count) {
  const session = new CalculatorSession();

  for (let index = 0; index < count; index += 1) {
    const outcome = run(session, `1+${index}`);
    assert.equal(outcome.exitCode, 0);
  }

  return session;
}

/** Projeção simples das entradas, para comparar com objetos literais. */
function plainEntries(session) {
  return session.historyEntries().map(({ index, expression, result }) => ({ index, expression, result }));
}

test('cada cálculo bem-sucedido é registado com expressão, resultado e posição', () => {
  const session = new CalculatorSession();

  assert.deepEqual(run(session, '2+3').stdout, ['5']);
  assert.deepEqual(run(session, '7*6').stdout, ['42']);

  assert.deepEqual(plainEntries(session), [
    { index: 1, expression: '2+3', result: '5' },
    { index: 2, expression: '7*6', result: '42' },
  ]);
  assert.equal(session.historySize, 2);
});

test('history sem argumentos lista por ordem crescente numerada a partir de 1', () => {
  const session = sessionWithEntries(3);

  const outcome = run(session, 'history');

  assert.equal(outcome.exitCode, 0);
  assert.deepEqual(outcome.stderr, []);
  assert.deepEqual(outcome.stdout, ['1) 1+0 = 1', '2) 1+1 = 2', '3) 1+2 = 3']);
});

test('history sem argumentos limita a 20 entradas, preservando a numeração original', () => {
  const session = sessionWithEntries(25);

  const outcome = run(session, 'history');

  assert.equal(outcome.exitCode, 0);
  assert.equal(outcome.stdout.length, 21, 'aviso de truncagem + 20 entradas');
  assert.equal(outcome.stdout[0], '(5 entradas anteriores não apresentadas.)');
  assert.equal(outcome.stdout[1], '6) 1+5 = 6');
  assert.equal(outcome.stdout.at(-1), '25) 1+24 = 25');
});

test('history 3 devolve apenas as 3 entradas mais recentes com numeração original', () => {
  const session = sessionWithEntries(5);

  const outcome = run(session, 'history 3');

  assert.equal(outcome.exitCode, 0);
  assert.deepEqual(outcome.stdout, ['3) 1+2 = 3', '4) 1+3 = 4', '5) 1+4 = 5']);
});

test('history N maior do que o total devolve todas as entradas sem erro', () => {
  const session = sessionWithEntries(3);

  const outcome = run(session, 'history 10');

  assert.equal(outcome.exitCode, 0);
  assert.deepEqual(outcome.stderr, []);
  assert.deepEqual(outcome.stdout, ['1) 1+0 = 1', '2) 1+1 = 2', '3) 1+2 = 3']);
});

test('history numa sessão sem cálculos apresenta a mensagem dedicada e código 0', () => {
  const session = new CalculatorSession();

  const outcome = run(session, 'history');

  assert.equal(outcome.exitCode, 0);
  assert.deepEqual(outcome.stderr, []);
  assert.deepEqual(outcome.stdout, [EMPTY_HISTORY_MESSAGE]);
  assert.equal(EMPTY_HISTORY_MESSAGE, 'Sem cálculos registados nesta sessão.');
});

test('expressões com erro não são registadas e não corrompem o histórico', () => {
  const session = sessionWithEntries(2);

  const divisionByZero = run(session, '1/0');
  assert.equal(divisionByZero.exitCode, 1);
  assert.deepEqual(divisionByZero.stdout, []);
  assert.deepEqual(divisionByZero.stderr, ['Erro: divisão por zero.']);

  const syntaxError = run(session, '2+');
  assert.equal(syntaxError.exitCode, 1);
  assert.deepEqual(syntaxError.stderr, ['Erro: expressão inválida.']);

  assert.equal(session.historySize, 2);
  assert.deepEqual(run(session, 'history').stdout, ['1) 1+0 = 1', '2) 1+1 = 2']);
});

test('comandos de consulta e de ajuda não são adicionados ao histórico', () => {
  const session = sessionWithEntries(2);

  run(session, 'history');
  run(session, 'history 1');
  run(session, 'help');

  assert.equal(session.historySize, 2);
  assert.deepEqual(
    session.historyEntries().map((entry) => entry.expression),
    ['1+0', '1+1'],
  );
});

test('o resultado listado é o valor guardado, sem recalcular a expressão', () => {
  let calls = 0;
  const session = new CalculatorSession({
    evaluate: () => {
      calls += 1;
      return 'resultado-fixo';
    },
  });

  run(session, '2+2');
  assert.equal(calls, 1);

  const outcome = run(session, 'history');

  assert.equal(calls, 1, 'a consulta do histórico não deve reavaliar expressões');
  assert.deepEqual(outcome.stdout, ['1) 2+2 = resultado-fixo']);
});

test('history com argumento inválido apresenta a mensagem de utilização e código não nulo', () => {
  for (const arg of ['abc', '0', '-1', '2.5']) {
    const session = sessionWithEntries(3);

    const outcome = run(session, `history ${arg}`);

    assert.notEqual(outcome.exitCode, 0, `esperava código de saída não nulo para ${arg}`);
    assert.equal(outcome.exitCode, HISTORY_USAGE_EXIT_CODE);
    assert.deepEqual(outcome.stdout, []);
    assert.deepEqual(outcome.stderr, [HISTORY_USAGE_MESSAGE]);
    assert.equal(session.historySize, 3, 'o histórico não pode ser alterado');
  }
});

test('history com argumentos extra é rejeitado com a mesma mensagem', () => {
  const session = sessionWithEntries(3);

  const outcome = run(session, 'history 3 4');

  assert.equal(outcome.exitCode, HISTORY_USAGE_EXIT_CODE);
  assert.deepEqual(outcome.stderr, [HISTORY_USAGE_MESSAGE]);
  assert.equal(session.historySize, 3);
});

test('depois de um erro de argumento o prompt continua ativo e history funciona', () => {
  const session = sessionWithEntries(3);

  run(session, 'history abc');
  run(session, 'history 0');

  const listing = run(session, 'history');

  assert.equal(listing.exitCode, 0);
  assert.deepEqual(listing.stdout, ['1) 1+0 = 1', '2) 1+1 = 2', '3) 1+2 = 3']);

  const calculation = run(session, '10-4');
  assert.equal(calculation.exitCode, 0);
  assert.deepEqual(calculation.stdout, ['6']);
  assert.equal(session.historySize, 4, 'apenas o cálculo válido foi registado');
});

test('uma nova sessão começa sempre com o histórico vazio', () => {
  const previous = sessionWithEntries(2);
  assert.equal(previous.historySize, 2);

  const fresh = new CalculatorSession();

  assert.equal(fresh.historySize, 0);
  assert.deepEqual(run(fresh, 'history').stdout, [EMPTY_HISTORY_MESSAGE]);
});

test('comandos vazios não produzem saída nem registos', () => {
  const session = new CalculatorSession();

  const outcome = run(session, '   ');

  assert.equal(outcome.exitCode, 0);
  assert.deepEqual(outcome.stdout, []);
  assert.deepEqual(outcome.stderr, []);
  assert.equal(session.historySize, 0);
});

test('exit sinaliza o fim da sessão', () => {
  const session = new CalculatorSession();

  assert.equal(session.execute('exit').shouldExit, true);
  assert.equal(session.execute('6/3').shouldExit, false);
});
