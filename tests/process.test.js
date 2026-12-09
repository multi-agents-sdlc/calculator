/**
 * Testes de processo: o binário real é arrancado com stdin/stdout redirecionados
 * para garantir que o comando documentado no README funciona e que a aplicação
 * termina sem erro quando o utilizador escolhe a opção de saída.
 */

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const entrypoint = fileURLToPath(new URL('../src/index.js', import.meta.url));
const readmePath = fileURLToPath(new URL('../README.md', import.meta.url));

/**
 * @param {string} input linhas escritas no stdin, uma por resposta
 */
function runCli(input) {
  return spawnSync(process.execPath, [entrypoint], {
    input,
    encoding: 'utf8',
    timeout: 10_000,
  });
}

describe('aplicação de consola (processo real)', () => {
  it('arranca, calcula e sai com código 0', () => {
    const result = runCli('1\n7\n5\n5\n');

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /1 - Adição/);
    assert.match(result.stdout, /7 \+ 5 = 12/);
    assert.match(result.stdout, /A sair da calculadora\./);
  });

  it('sobrevive a divisão por zero e a entradas inválidas', () => {
    const result = runCli('abc\n4\n10\n0\n2\n9\nabc\n1\n3\n3\n5\n');

    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /Opção inválida/);
    assert.match(result.stdout, /Não é possível dividir por zero/);
    assert.match(result.stdout, /Valor inválido/);
    assert.match(result.stdout, /3 \+ 3 = 6/);
    assert.equal(result.stderr, '');
  });

  it('termina sem erro com a opção de saída apenas', () => {
    const result = runCli('5\n');

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
  });
});

describe('documentação executável', () => {
  it('o README documenta como arrancar a aplicação e correr os testes', () => {
    const readme = readFileSync(readmePath, 'utf8');

    assert.match(readme, /npm install/);
    assert.match(readme, /npm start/);
    assert.match(readme, /npm test/);
  });
});
