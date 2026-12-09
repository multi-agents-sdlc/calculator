import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { EXIT_COMMAND, INPUT_FORMAT } from '../src/messages.js';

const ENTRY_POINT = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'src',
  'index.js',
);

/**
 * Executa o ponto de entrada real com uma entrada de stdin fixa.
 *
 * @param {string} input
 */
function runCli(input) {
  return spawnSync(process.execPath, [ENTRY_POINT], {
    input,
    encoding: 'utf8',
    timeout: 10_000,
  });
}

test('a aplicação arranca sem erros e apresenta mensagem inicial', () => {
  const result = runCli(`${EXIT_COMMAND}\n`);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, '');
  assert.match(result.stdout, /Calculadora de consola/);
  assert.ok(result.stdout.includes(INPUT_FORMAT), 'deve documentar o formato de entrada');
});

test('termina com código de saída 0 pelo comando de saída', () => {
  const result = runCli(`${EXIT_COMMAND}\n`);

  assert.equal(result.status, 0);
  assert.match(result.stdout, /terminada/i);
});

test('termina com código de saída 0 quando o stdin fecha (EOF/Ctrl+D)', () => {
  const result = runCli('');

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Calculadora de consola/);
});

test('mantém-se disponível para novos cálculos e não bloqueia a terminação', () => {
  const result = runCli(`2 + 3\n10 - 4\n${EXIT_COMMAND}\n`);

  assert.equal(result.status, 0, result.stderr);
  const prompts = result.stdout.split('> ').length - 1;
  assert.ok(prompts >= 3, `esperava novo prompt após cada linha, obtive ${prompts}`);
  assert.match(result.stdout, /terminada/i);
});
