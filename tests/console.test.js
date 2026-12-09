import assert from 'node:assert/strict';
import { Readable, Writable } from 'node:stream';
import { describe, test } from 'node:test';

import { createSession } from '../src/console/session.js';
import { runConsole } from '../src/console/runner.js';
import { ERROR_CODES } from '../src/domain/errors.js';
import { messageForError } from '../src/domain/messages.js';

/**
 * Cria um output em memoria que regista as linhas escritas pelo ciclo.
 * @returns {{ stream: Writable, lines: () => string[] }}
 */
function createOutput() {
  /** @type {string[]} */
  const chunks = [];

  const stream = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(Buffer.from(chunk).toString('utf8'));
      callback();
    },
  });

  return {
    stream,
    lines() {
      return chunks
        .join('')
        .split('\n')
        .filter((line) => line.trim() !== '');
    },
  };
}

/**
 * @param {string[]} lines
 * @returns {Readable}
 */
function inputOf(lines) {
  return Readable.from(lines.map((line) => `${line}\n`));
}

describe('sessao de consola: um passo de cada vez', () => {
  test('devolve resultado formatado para as quatro operacoes', () => {
    const session = createSession();

    assert.deepEqual(session.handle('2 + 3'), { type: 'result', value: 5, text: '5' });
    assert.deepEqual(session.handle('10 - 4'), { type: 'result', value: 6, text: '6' });
    assert.deepEqual(session.handle('6 * 7'), { type: 'result', value: 42, text: '42' });
    assert.deepEqual(session.handle('9 / 3'), { type: 'result', value: 3, text: '3' });
  });

  test('devolve 3.75 e -3 segundo os criterios da user story', () => {
    const session = createSession();

    assert.equal(session.handle('7.5 / 2').text, '3.75');
    assert.equal(session.handle('-5 + 2').text, '-3');
  });

  test('erro deixa a sessao disponivel para o passo seguinte', () => {
    const session = createSession();

    const failure = session.handle('5 / 0');

    assert.equal(failure.type, 'error');
    assert.equal(failure.text, messageForError(ERROR_CODES.DIVISION_BY_ZERO));

    assert.deepEqual(session.handle('5 + 0'), { type: 'result', value: 5, text: '5' });
  });

  test('reconhece o comando de saida sem distinguir maiusculas', () => {
    const session = createSession();

    for (const command of ['sair', 'SAIR', 'Sair', '  sair  ', 'exit', 'quit']) {
      assert.equal(session.handle(command).type, 'exit', `falhou para "${command}"`);
    }
  });

  test('ignora linhas em branco', () => {
    const session = createSession();

    assert.deepEqual(session.handle(''), { type: 'empty', text: '' });
    assert.deepEqual(session.handle('   '), { type: 'empty', text: '' });
  });
});

describe('integracao do ciclo de consola', () => {
  test('calcula, sobrevive a erro, responde ao sucesso seguinte e sai com codigo 0', async () => {
    const output = createOutput();

    const exitCode = await runConsole({
      input: inputOf(['2 + 3', 'abc + 2', '9 / 3', 'sair']),
      output: output.stream,
    });

    assert.equal(exitCode, 0);
    assert.deepEqual(output.lines(), ['5', messageForError(ERROR_CODES.INVALID_NUMBER), '3']);
  });

  test('entrada valida, entrada invalida e depois "sair" respeitam a ordem das saidas', async () => {
    const output = createOutput();

    const exitCode = await runConsole({
      input: inputOf(['6 * 7', '5 ^ 2', 'sair']),
      output: output.stream,
    });

    const lines = output.lines();

    assert.equal(exitCode, 0);
    assert.equal(lines.length, 2);
    assert.equal(lines[0], '42');
    assert.equal(lines[1], messageForError(ERROR_CODES.UNKNOWN_OPERATOR));
    assert.equal(lines.includes('sair'), false);
  });

  test('divisao por zero nao mostra resultado numerico e mantem a aplicacao ativa', async () => {
    const output = createOutput();

    const exitCode = await runConsole({
      input: inputOf(['5 / 0', '7.5 / 2', 'sair']),
      output: output.stream,
    });

    const lines = output.lines();

    assert.equal(exitCode, 0);
    assert.equal(lines.length, 2);
    assert.equal(lines[0], messageForError(ERROR_CODES.DIVISION_BY_ZERO));
    assert.equal(lines[1], '3.75');
    assert.equal(lines.filter((line) => /^-?\d/.test(line)).length, 1);
  });

  test('EOF sem comando de saida termina com codigo 0', async () => {
    const output = createOutput();

    const exitCode = await runConsole({
      input: inputOf(['10 - 4']),
      output: output.stream,
    });

    assert.equal(exitCode, 0);
    assert.deepEqual(output.lines(), ['6']);
  });

  test('cobre as quatro operacoes ao nivel do ciclo de consola', async () => {
    const output = createOutput();

    const exitCode = await runConsole({
      input: inputOf(['2 + 3', '10 - 4', '6 * 7', '9 / 3', 'sair']),
      output: output.stream,
    });

    assert.equal(exitCode, 0);
    assert.deepEqual(output.lines(), ['5', '6', '42', '3']);
  });
});
