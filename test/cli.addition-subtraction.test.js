/**
 * Testes de integração da calculadora de consola (processo real).
 *
 * Os testes de `session.test.js` validam a máquina de estados sem I/O; este
 * ficheiro valida o caminho documentado no README: `node src/index.js` com
 * stdin/stdout reais. Cobre as operações de adição e subtração com valores
 * positivos, negativos, zero e decimais, além de entrada inválida e saída
 * limpa, garantindo que o processo termina com código 0.
 */

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

/** Caminho do binário documentado no README (`pnpm start`). */
const ENTRY_POINT = fileURLToPath(new URL('../src/index.js', import.meta.url));

/**
 * Executa a calculadora num processo próprio, enviando as linhas indicadas.
 *
 * @param {string[]} lines Linhas submetidas ao stdin, uma por entrada.
 * @param {{ timeoutMs?: number }} [options]
 * @returns {Promise<{ code: number | null, stdout: string, stderr: string }>}
 */
function runCli(lines, { timeoutMs = 15_000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [ENTRY_POINT], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';
    let settled = false;

    const finish = (fn) => {
      if (settled) {
        return;
      }
      settled = true;
      clearTimeout(timer);
      fn();
    };

    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      finish(() =>
        reject(new Error(`A calculadora não terminou em ${timeoutMs} ms.\nstdout:\n${stdout}`)),
      );
    }, timeoutMs);
    timer.unref?.();

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (error) => finish(() => reject(error)));
    child.on('close', (code) => finish(() => resolve({ code, stdout, stderr })));

    // Envia todas as entradas de uma vez e fecha o stdin para simular o fim
    // da sessão caso o utilizador nunca escolha a opção de saída.
    child.stdin.end(lines.map((line) => `${line}\n`).join(''));
  });
}

describe('CLI: arranque e menu', () => {
  it('apresenta as opções de adição, subtração, multiplicação, divisão e saída', async () => {
    const { code, stdout } = await runCli(['5']);

    assert.equal(code, 0);
    assert.match(stdout, /Calculadora/);
    assert.match(stdout, /1\) Adição/);
    assert.match(stdout, /2\) Subtração/);
    assert.match(stdout, /3\) Multiplicação/);
    assert.match(stdout, /4\) Divisão/);
    assert.match(stdout, /5\) Sair/);
    assert.match(stdout, /Opção: /);
  });
});

describe('CLI: adição', () => {
  it('apresenta 5 para 2 + 3', async () => {
    const { code, stdout, stderr } = await runCli(['1', '2', '3', '5']);

    assert.equal(code, 0);
    assert.equal(stderr, '');
    assert.match(stdout, /Resultado: 5/);
  });

  it('soma valores negativos', async () => {
    const { code, stdout } = await runCli(['1', '-7', '-3', '5']);

    assert.equal(code, 0);
    assert.match(stdout, /Resultado: -10/);
  });

  it('soma com zero em ambos os operandos', async () => {
    const { code, stdout } = await runCli(['1', '0', '0', '5']);

    assert.equal(code, 0);
    assert.match(stdout, /Resultado: 0/);
  });

  it('soma decimais sem ruído de vírgula flutuante', async () => {
    const { code, stdout } = await runCli(['1', '0.1', '0.2', '5']);

    assert.equal(code, 0);
    assert.match(stdout, /Resultado: 0\.3/);
  });
});

describe('CLI: subtração', () => {
  it('apresenta 5 para 7 - 2', async () => {
    const { code, stdout, stderr } = await runCli(['2', '7', '2', '5']);

    assert.equal(code, 0);
    assert.equal(stderr, '');
    assert.match(stdout, /Resultado: 5/);
  });

  it('subtrai valores negativos', async () => {
    const { code, stdout } = await runCli(['2', '-1', '-4', '5']);

    assert.equal(code, 0);
    assert.match(stdout, /Resultado: 3/);
  });

  it('subtrai com zero e devolve resultado negativo', async () => {
    const { code, stdout } = await runCli(['2', '0', '4', '5']);

    assert.equal(code, 0);
    assert.match(stdout, /Resultado: -4/);
  });
});

describe('CLI: robustez do fluxo', () => {
  it('mantém a aplicação viva após entradas inválidas e calcula depois', async () => {
    // menu inválido -> menu inválido -> adição -> operando inválido -> 2 + 3 -> sair
    const { code, stdout } = await runCli(['9', 'abc', '1', 'x', '2', '3', '5']);

    assert.equal(code, 0);
    assert.match(stdout, /Erro: opção "9" inválida/);
    assert.match(stdout, /não é um número válido/);
    assert.match(stdout, /Resultado: 5/);
  });

  it('termina sem erro na opção de saída', async () => {
    const { code, stdout, stderr } = await runCli(['1', '2', '3', '5']);

    assert.equal(code, 0);
    assert.equal(stderr, '');
    assert.match(stdout, /Até breve/);
  });
});
