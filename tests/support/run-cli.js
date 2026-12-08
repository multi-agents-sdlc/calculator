/**
 * Helper de integração: executa a CLI num processo filho, escreve uma sequência
 * de linhas na entrada padrão e devolve stdout, stderr e código de saída.
 *
 * Testar pelo processo real (em vez de chamar funções internas) garante que o
 * comportamento observável do terminal — incluindo códigos de saída e ausência
 * de stack traces — se mantém após alterações futuras.
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CLI_PATH = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../src/terminal/cli.js',
);

export const DEFAULT_TIMEOUT_MS = 15_000;

/**
 * @param {string[]} lines linhas a enviar para stdin (sem quebras de linha)
 * @param {{ timeoutMs?: number }} [options]
 * @returns {Promise<{
 *   code: number | null,
 *   signal: NodeJS.Signals | null,
 *   stdout: string,
 *   stderr: string,
 *   output: string,
 * }>}
 */
export function runCli(lines, { timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI_PATH], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    /** @type {string} */
    let stdout = '';
    /** @type {string} */
    let stderr = '';
    let settled = false;

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });

    // O processo pode terminar antes de escrevermos tudo (ex.: comando de saída
    // seguido de linhas extra); a escrita falhada não é um erro do teste.
    child.stdin.on('error', () => {});

    const timer = setTimeout(() => {
      if (settled) {
        return;
      }

      settled = true;
      child.kill('SIGKILL');
      reject(new Error(`A CLI não terminou em ${timeoutMs}ms. stdout=${JSON.stringify(stdout)}`));
    }, timeoutMs);

    child.on('error', (error) => {
      if (settled) {
        return;
      }

      settled = true;
      clearTimeout(timer);
      reject(error);
    });

    child.on('close', (code, signal) => {
      if (settled) {
        return;
      }

      settled = true;
      clearTimeout(timer);
      resolve({ code, signal, stdout, stderr, output: `${stdout}${stderr}` });
    });

    if (lines.length === 0) {
      child.stdin.end();
      return;
    }

    child.stdin.end(`${lines.join('\n')}\n`);
  });
}
