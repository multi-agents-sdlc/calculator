import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import { EMPTY_INPUT_MESSAGE, GOODBYE_MESSAGE, HELP_TEXT } from '../src/cli/messages.js';

const ENTRY_POINT = fileURLToPath(new URL('../src/index.js', import.meta.url));

/**
 * Corre a aplicação real com stdin pipeado.
 *
 * @param {string} input
 * @returns {{ status: number | null, signal: string | null, stdout: string, stderr: string }}
 */
function runCli(input) {
  const result = spawnSync(process.execPath, [ENTRY_POINT], {
    input,
    encoding: 'utf8',
    timeout: 15_000,
  });

  return {
    status: result.status,
    signal: result.signal,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

describe('cli (integração)', () => {
  it('arranca com o menu, executa cálculos consecutivos e encerra com código 0', () => {
    const { status, signal, stdout, stderr } = runCli('soma 2 3\nmultiplicacao 4 5\nsair\n');

    assert.equal(stderr, '');
    assert.ok(stdout.includes(HELP_TEXT), 'menu de ajuda ausente');
    assert.ok(stdout.includes('Resultado: 5'));
    assert.ok(stdout.includes('Resultado: 20'));
    assert.equal(stdout.trimEnd().split('\n').at(-1), GOODBYE_MESSAGE);
    assert.equal(signal, null, 'o processo não deve ser terminado por timeout');
    assert.equal(status, 0, 'o encerramento controlado deve sair com código 0');
  });

  it('termina de forma limpa com input vazio e comandos inválidos', () => {
    const { status, stdout } = runCli('\n   \nsoma 2 abc\nraiz 4\nexit\n');

    assert.ok(stdout.includes(EMPTY_INPUT_MESSAGE));
    assert.ok(stdout.includes('Erro: Operando inválido: "abc"'));
    assert.ok(stdout.includes('Erro: Operação desconhecida: "raiz"'));
    assert.equal(stdout.trimEnd().split('\n').at(-1), GOODBYE_MESSAGE);
    assert.equal(status, 0);
  });

  it('não executa cálculos nem mostra novo menu depois do comando de encerramento', () => {
    const { status, stdout } = runCli('quit\nsoma 1 1\najuda\n');

    assert.ok(!stdout.includes('Resultado:'));
    assert.equal(stdout.split(HELP_TEXT).length - 1, 1, 'apenas o menu de arranque');
    assert.equal(stdout.trimEnd().split('\n').at(-1), GOODBYE_MESSAGE);
    assert.equal(status, 0);
  });

  it('encerra sem erros quando o input termina sem comando de encerramento', () => {
    const { status, stdout, signal } = runCli('soma 1 1\n');

    assert.ok(stdout.includes('Resultado: 2'));
    assert.ok(!stdout.includes(GOODBYE_MESSAGE));
    assert.equal(signal, null);
    assert.equal(status, 0);
  });
});
