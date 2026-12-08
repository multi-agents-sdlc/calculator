/**
 * Helper dos testes de integração: executa a calculadora como um processo real,
 * injeta linhas no stdin (a simular o terminal) e recolhe stdout/stderr e o
 * código de saída.
 */

import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = fileURLToPath(new URL('../..', import.meta.url));

const ENTRY = fileURLToPath(new URL('../../src/cli/index.js', import.meta.url));

/**
 * @param {string[] | string} input linhas submetidas no terminal
 * @param {{ timeoutMs?: number }} [options]
 * @returns {Promise<{ code: number | null, signal: string | null, stdout: string, stderr: string }>}
 */
export function runCalculatorCli(input, { timeoutMs = 8000 } = {}) {
  const lines = Array.isArray(input) ? input : [input];

  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [ENTRY], {
      cwd: REPO_ROOT,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(
        new Error(
          `A aplicação não terminou em ${timeoutMs}ms (input possivelmente bloqueado).\n` +
            `stdout:\n${stdout}\nstderr:\n${stderr}`,
        ),
      );
    }, timeoutMs);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });

    child.on('close', (code, signal) => {
      clearTimeout(timer);
      resolve({ code, signal, stdout, stderr });
    });

    child.stdin.end(`${lines.join('\n')}\n`);
  });
}

/**
 * Conta ocorrências não sobrepostas de `needle` em `text`.
 *
 * @param {string} text
 * @param {string} needle
 */
export function countOccurrences(text, needle) {
  return text.split(needle).length - 1;
}
