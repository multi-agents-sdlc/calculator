import test from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';

import { startCli } from '../src/cli.js';
import { FAREWELL_MESSAGE } from '../src/session.js';

/**
 * Corre a CLI com streams em memória e devolve o texto escrito no output.
 *
 * @param {string[]} inputs Linhas submetidas ao terminal.
 * @param {{ closeInput?: boolean }} [options]
 */
async function runCli(inputs, { closeInput = false } = {}) {
  const input = new PassThrough();
  const output = new PassThrough();
  let written = '';

  output.on('data', (chunk) => {
    written += chunk.toString();
  });

  const done = startCli({ input, output });

  for (const line of inputs) {
    input.write(`${line}\n`);
  }
  if (closeInput) {
    input.end();
  }

  const exitCode = await done;
  input.destroy();
  output.destroy();

  return { exitCode, text: written };
}

test('arranca com o menu impresso e encerra com código 0 no comando de saída', async () => {
  const { exitCode, text } = await runCli(['sair']);

  assert.equal(exitCode, 0);
  assert.match(text, /Calculadora de terminal/);
  assert.match(text, /Operações disponíveis:/);
  assert.match(text, /encerra a aplicação/);
  assert.ok(text.trimEnd().endsWith(FAREWELL_MESSAGE));
});

test('executa vários cálculos seguidos numa única execução', async () => {
  const { exitCode, text } = await runCli(['soma 2 3', 'multiplicacao 4 5', 'divisao 10 4', 'sair']);

  assert.equal(exitCode, 0);
  assert.match(text, /= 5/);
  assert.match(text, /= 20/);
  assert.match(text, /= 2\.5/);
});

test('o comando de ajuda reimprime o menu durante a sessão', async () => {
  const { exitCode, text } = await runCli(['ajuda', 'sair']);

  assert.equal(exitCode, 0);
  assert.equal(text.match(/Operações disponíveis:/g).length, 2);
});

test('entrada inválida e entrada vazia não terminam a aplicação', async () => {
  const { exitCode, text } = await runCli(['   ', 'potencia 2 3', 'soma 1 abc', 'soma 1 1', 'sair']);

  assert.equal(exitCode, 0);
  assert.match(text, /Entrada vazia\./);
  assert.match(text, /Comando desconhecido: "potencia"\./);
  assert.match(text, /Operando inválido: "abc"\./);
  assert.match(text, /= 2/);
  assert.equal(text.match(/Até breve!/g).length, 1);
});

test('fim de input (EOF) encerra de forma limpa com código 0', async () => {
  const { exitCode, text } = await runCli(['soma 1 2'], { closeInput: true });

  assert.equal(exitCode, 0);
  assert.match(text, /= 3/);
  assert.equal(text.match(/Até breve!/g).length, 1);
});
