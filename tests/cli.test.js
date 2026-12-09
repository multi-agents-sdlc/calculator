import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, test } from 'node:test';

import { ERROR_CODES } from '../src/domain/errors.js';
import { messageForError } from '../src/domain/messages.js';

const CLI_PATH = fileURLToPath(new URL('../src/cli.js', import.meta.url));

/**
 * Corre a aplicacao real com a entrada indicada e devolve stdout + codigo de saida.
 * @param {string} stdin
 * @returns {Promise<{ exitCode: number | null, lines: string[] }>}
 */
function runCli(stdin) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI_PATH], { stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';

    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.on('error', reject);
    child.on('close', (exitCode) => {
      resolve({
        exitCode,
        lines: stdout
          .split('\n')
          .filter((line) => line.trim() !== ''),
      });
    });

    child.stdin.end(stdin);
  });
}

describe('aplicacao de consola (processo real)', () => {
  test('entrada valida, invalida e "sair" devolvem codigo de saida 0 na ordem certa', async () => {
    const { exitCode, lines } = await runCli('2 + 3\nabc + 2\nsair\n');

    assert.equal(exitCode, 0);
    assert.deepEqual(lines, ['5', messageForError(ERROR_CODES.INVALID_NUMBER)]);
  });

  test('EOF (Ctrl+D) encerra de forma limpa', async () => {
    const { exitCode, lines } = await runCli('9 / 3\n');

    assert.equal(exitCode, 0);
    assert.deepEqual(lines, ['3']);
  });

  test('nao requer rede, autenticacao nem ficheiros externos para calcular', async () => {
    const { exitCode, lines } = await runCli('7.5 / 2\n-5 + 2\nsair\n');

    assert.equal(exitCode, 0);
    assert.deepEqual(lines, ['3.75', '-3']);
  });
});
