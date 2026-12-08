import assert from 'node:assert/strict';
import test from 'node:test';
import { createInMemoryHistoryRepository } from '../src/application/history-repository.js';
import {
  DEFAULT_HISTORY_LIMIT,
  EMPTY_HISTORY_MESSAGE,
  HISTORY_USAGE_MESSAGE,
  parseHistoryLimit,
  runHistoryCommand
} from '../src/application/history-command.js';

function seed(repository, count, build = (index) => [`${index}+1`, String(index + 1)]) {
  for (let index = 1; index <= count; index += 1) {
    const [expression, result] = build(index);
    repository.add(expression, result);
  }
  return repository;
}

test('o repositório numera as entradas a partir de 1 por ordem cronológica', () => {
  const repository = createInMemoryHistoryRepository();
  const first = repository.add('2+3', '5');
  const second = repository.add('7*6', '42');

  assert.deepEqual(first, { position: 1, expression: '2+3', result: '5' });
  assert.deepEqual(second, { position: 2, expression: '7*6', result: '42' });
  assert.equal(repository.size(), 2);
  assert.deepEqual(
    repository.list().map((entry) => entry.position),
    [1, 2]
  );
});

test('o repositório é a única fonte de verdade e devolve cópias da lista', () => {
  const repository = seed(createInMemoryHistoryRepository(), 2);
  const snapshot = repository.list();
  snapshot.push({ position: 99, expression: 'x', result: 'y' });
  snapshot[0].expression = 'alterada';

  assert.equal(repository.size(), 2);
  assert.equal(repository.list()[0].expression, '1+1');
});

test('instâncias distintas do repositório não partilham estado', () => {
  const first = seed(createInMemoryHistoryRepository(), 3);
  const second = createInMemoryHistoryRepository();

  assert.equal(first.size(), 3);
  assert.equal(second.size(), 0);
  assert.deepEqual(runHistoryCommand(second), { output: [EMPTY_HISTORY_MESSAGE], exitCode: 0 });
});

test('history sem entradas devolve a mensagem de sessão vazia com código 0', () => {
  const repository = createInMemoryHistoryRepository();
  assert.deepEqual(runHistoryCommand(repository), { output: [EMPTY_HISTORY_MESSAGE], exitCode: 0 });
});

test('history lista as entradas por ordem crescente, numeradas a partir de 1', () => {
  const repository = seed(createInMemoryHistoryRepository(), 3);
  assert.deepEqual(runHistoryCommand(repository), {
    output: ['1: 1+1 = 2', '2: 2+1 = 3', '3: 3+1 = 4'],
    exitCode: 0
  });
});

test('history mostra as 20 entradas mais recentes e avisa das anteriores', () => {
  const repository = seed(createInMemoryHistoryRepository(), 25);
  const { output, exitCode } = runHistoryCommand(repository);

  assert.equal(exitCode, 0);
  assert.equal(output.length, 1 + DEFAULT_HISTORY_LIMIT);
  assert.match(output[0], /5 entradas anteriores não apresentadas/);
  assert.equal(output[1], '6: 6+1 = 7');
  assert.equal(output.at(-1), '25: 25+1 = 26');
});

test('history N mostra apenas as N entradas mais recentes com numeração original', () => {
  const repository = seed(createInMemoryHistoryRepository(), 5);
  assert.deepEqual(runHistoryCommand(repository, ['3']), {
    output: ['3: 3+1 = 4', '4: 4+1 = 5', '5: 5+1 = 6'],
    exitCode: 0
  });
});

test('history N maior do que o total mostra todas as entradas', () => {
  const repository = seed(createInMemoryHistoryRepository(), 2);
  assert.deepEqual(runHistoryCommand(repository, ['10']), {
    output: ['1: 1+1 = 2', '2: 2+1 = 3'],
    exitCode: 0
  });
});

test('o resultado apresentado é o guardado, sem recalcular a expressão', () => {
  const repository = createInMemoryHistoryRepository();
  repository.add('2+3', 'resultado-guardado');

  assert.deepEqual(runHistoryCommand(repository), {
    output: ['1: 2+3 = resultado-guardado'],
    exitCode: 0
  });
});

test('argumentos inválidos de history devolvem erro de utilização e não alteram o histórico', () => {
  for (const argument of ['abc', '-1', '0', '1.5', '0.0', '+3', ' ', '1e3']) {
    const repository = seed(createInMemoryHistoryRepository(), 2);
    const before = repository.list();

    const outcome = runHistoryCommand(repository, [argument]);

    assert.deepEqual(outcome, { output: [HISTORY_USAGE_MESSAGE], exitCode: 2 }, `argumento: "${argument}"`);
    assert.deepEqual(repository.list(), before);
  }
});

test('history com demasiados argumentos é erro de utilização', () => {
  const repository = seed(createInMemoryHistoryRepository(), 1);
  assert.deepEqual(runHistoryCommand(repository, ['3', '4']), {
    output: [HISTORY_USAGE_MESSAGE],
    exitCode: 2
  });
  assert.equal(repository.size(), 1);
});

test('parseHistoryLimit aceita apenas inteiros positivos', () => {
  assert.equal(parseHistoryLimit('1'), 1);
  assert.equal(parseHistoryLimit('20'), 20);
  assert.equal(parseHistoryLimit('0'), null);
  assert.equal(parseHistoryLimit('-1'), null);
  assert.equal(parseHistoryLimit('abc'), null);
  assert.equal(parseHistoryLimit(''), null);
  assert.equal(parseHistoryLimit('99999999999999999999'), null);
});
