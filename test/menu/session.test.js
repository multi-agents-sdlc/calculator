import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { describe, test } from 'node:test';

import { createMenuReader, nextIntent } from '../../src/menu/input.js';
import { IntentType } from '../../src/menu/parseChoice.js';
import { formatHelp } from '../../src/menu/catalog.js';

/**
 * Simula o ciclo principal da aplicação: apresenta o menu, lê uma escolha,
 * reage à intenção devolvida e volta ao menu. Só termina com o comando de saída
 * ou com o fim da entrada (EOF).
 *
 * @param {import('../../src/menu/input.js').MenuReader} reader
 */
async function runSession(reader) {
  /** @type {string[]} */
  const output = [];
  /** @type {number[]} */
  const executed = [];
  /** @type {string[]} */
  let exitReason = '';

  for (;;) {
    output.push('MENU');

    const intent = await nextIntent(reader);

    if (intent === null) {
      exitReason = 'eof';
      break;
    }

    if (intent.type === IntentType.EXIT) {
      output.push('A encerrar a aplicação. Até breve!');
      exitReason = 'exit';
      break;
    }

    if (intent.type === IntentType.HELP) {
      output.push(formatHelp());
      continue;
    }

    if (intent.type === IntentType.ERROR) {
      output.push(intent.message);
      continue;
    }

    executed.push(intent.operationId);
    output.push(`RESULTADO ${intent.operationId}`);
  }

  return { output, executed, exitReason };
}

/** @param {string[]} chunks */
function readerFor(chunks) {
  return createMenuReader(Readable.from(chunks));
}

describe('sessão interactiva do menu', () => {
  test('três cálculos seguidos mantêm a sessão activa e devolvem todos os resultados', async () => {
    const reader = readerFor(['1\n', '2\n', '3\n', 'sair\n']);

    const session = await runSession(reader);
    reader.close();

    assert.deepEqual(session.executed, [1, 2, 3]);
    assert.equal(
      session.output.filter((line) => line.startsWith('RESULTADO')).length,
      3,
    );
    assert.equal(session.exitReason, 'exit');
  });

  test('entradas inválidas mostram erro e o menu reaparece sem terminar', async () => {
    const reader = readerFor(['\n', 'abc\n', '9\n', 'sair\n']);

    const session = await runSession(reader);
    reader.close();

    assert.deepEqual(session.executed, []);
    assert.equal(session.output.filter((line) => line === 'MENU').length, 4);
    assert.equal(session.output.filter((line) => /inválid|Não introduziu/i.test(line)).length, 3);
    assert.equal(session.exitReason, 'exit');
  });

  test('a ajuda é apresentada e a sessão continua com um cálculo, sem terminar', async () => {
    const reader = readerFor(['ajuda\n', '4\n', 'sair\n']);

    const session = await runSession(reader);
    reader.close();

    assert.equal(session.output.filter((line) => line.includes('Operações disponíveis')).length, 1);
    assert.deepEqual(session.executed, [4]);
    assert.equal(session.exitReason, 'exit');
  });

  test('o comando de saída encerra com mensagem de despedida', async () => {
    const reader = readerFor(['sair\n', '1\n']);

    const session = await runSession(reader);
    reader.close();

    assert.equal(session.exitReason, 'exit');
    assert.deepEqual(session.executed, []);
    assert.ok(session.output.at(-2) === 'MENU');
    assert.match(session.output.at(-1), /A encerrar/);
  });

  test('EOF (entrada fechada) encerra a sessão de forma controlada', async () => {
    const reader = readerFor([]);
    const session = await runSession(reader);
    reader.close();

    assert.equal(session.exitReason, 'eof');
    assert.deepEqual(session.executed, []);

    const partiallyFed = readerFor(['1\n']);
    const partialSession = await runSession(partiallyFed);
    partiallyFed.close();

    assert.deepEqual(partialSession.executed, [1]);
    assert.equal(partialSession.exitReason, 'eof');
  });
});
