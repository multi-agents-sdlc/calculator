import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { MENSAGEM_ERRO_UTILIZACAO, MENSAGEM_HISTORICO_VAZIO } from '../src/session.js';
import { MSG_DIVISAO_ZERO } from '../src/evaluator.js';

const BIN = fileURLToPath(new URL('../bin/calc.js', import.meta.url));

/**
 * Corre a CLI com entrada canalizada (sem TTY dedicado).
 * @param {string} entrada
 */
function correrCli(entrada) {
  const resultado = spawnSync(process.execPath, [BIN], {
    input: entrada,
    encoding: 'utf8',
    timeout: 15_000,
    env: { ...process.env, NO_COLOR: '1' },
  });

  assert.equal(resultado.error, undefined, 'a CLI não pode bloquear nem exceder o timeout');
  return { stdout: resultado.stdout, stderr: resultado.stderr, status: resultado.status };
}

test('cli: cálculo e history a partir de entrada canalizada', () => {
  const { stdout, stderr, status } = correrCli('2+3\nhistory\n');

  assert.equal(status, 0);
  assert.equal(stderr, '');
  assert.equal(stdout, '5\n1: 2+3 = 5\n');
});

test('cli: history em sessão vazia termina com código 0', () => {
  const { stdout, status } = correrCli('history\n');

  assert.equal(status, 0);
  assert.equal(stdout, `${MENSAGEM_HISTORICO_VAZIO}\n`);
});

test('cli: expressão com erro não é registada no histórico', () => {
  const { stdout, status } = correrCli('1/0\nhistory\n');

  assert.equal(status, 1);
  assert.equal(stdout, `${MSG_DIVISAO_ZERO}\n${MENSAGEM_HISTORICO_VAZIO}\n`);
});

test('cli: argumento inválido de history termina com código diferente de 0', () => {
  const { stdout, status } = correrCli('2+3\nhistory abc\n');

  assert.notEqual(status, 0);
  assert.equal(stdout, `5\n${MENSAGEM_ERRO_UTILIZACAO}\n`);
});

test('cli: history N lista apenas as N entradas mais recentes', () => {
  const { stdout, status } = correrCli('2+3\n4+4\n10/2\nhistory 2\n');

  assert.equal(status, 0);
  assert.equal(stdout, '5\n8\n5\n2: 4+4 = 8\n3: 10/2 = 5\n');
});

test('cli: sair interrompe o processamento das linhas seguintes', () => {
  const { stdout, status } = correrCli('2+3\nsair\n4+4\n');

  assert.equal(status, 0);
  assert.equal(stdout, '5\n');
});

test('cli: execução sem TTY é determinística e repetível', () => {
  const entrada = '2+3\n0.1+0.2\n1/0\nhistory 2\nhistory\nhelp\n';
  const primeira = correrCli(entrada);
  const segunda = correrCli(entrada);

  assert.equal(primeira.status, 1);
  assert.equal(segunda.status, primeira.status);
  assert.equal(segunda.stdout, primeira.stdout);
  assert.equal(segunda.stderr, primeira.stderr);
  assert.ok(primeira.stdout.includes('1: 2+3 = 5'), 'deve conter a primeira entrada do histórico');
});
