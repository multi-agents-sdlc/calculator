import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import { describe, it } from 'node:test';

import { runCli } from '../src/cli.js';

/**
 * Corre o CLI com input pré-definido e devolve o texto escrito no output.
 * @param {string} input
 * @returns {Promise<string[]>}
 */
async function runInteractive(input) {
  const stdin = new PassThrough();
  const stdout = new PassThrough();
  const lines = [];

  stdout.on('data', (chunk) => {
    for (const line of String(chunk).split('\n')) {
      if (line !== '') {
        lines.push(line);
      }
    }
  });

  const finished = runCli({ input: stdin, output: stdout });
  stdin.end(input);
  await finished;

  return lines;
}

describe('CLI', () => {
  it('imprime o histórico e termina com o comando exit', async () => {
    const lines = await runInteractive('1 + 2\n10 / 4\nhistory\nexit\n');

    assert.deepEqual(lines.slice(0, 4), [
      'Calculadora de terminal. Introduz uma expressão, "history" para o histórico ou "exit" para sair.',
      '3',
      '2.5',
      '1: 1 + 2 = 3',
    ]);
    assert.ok(lines.includes('2: 10 / 4 = 2.5'));
  });

  it('mantém a sessão utilizável após erro e após histórico vazio', async () => {
    const lines = await runInteractive('history\n1 / 0\n2 + 2\nhistory\nexit\n');

    assert.ok(lines.some((line) => line.includes('Histórico vazio')));
    assert.ok(lines.some((line) => line.includes('Divisão por zero')));
    assert.ok(lines.includes('4'));
    assert.ok(lines.includes('1: 2 + 2 = 4'));
  });
});
