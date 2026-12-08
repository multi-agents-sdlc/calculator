#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora de terminal.
 *
 * Única camada que depende de stdin/stdout: abre a interface de leitura,
 * corre a sessão e garante que o processo termina com código de saída 0
 * quando o utilizador usa o comando de encerramento.
 */

import { createInterface } from 'node:readline';

import { evaluate } from './application/evaluate.js';
import { runSession } from './cli/session.js';

/**
 * @returns {Promise<number>} Código de saída do processo.
 */
export async function main() {
  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: process.stdin.isTTY === true,
    historySize: 100,
  });

  const write = (line) => {
    process.stdout.write(`${line}\n`);
  };

  try {
    await runSession({
      lines: terminal,
      write,
      calculate: (command) => evaluate(command),
      onExit: () => {
        // Liberta stdin/readline: nada fica bloqueado à espera de input.
        terminal.close();
      },
    });
  } catch (error) {
    terminal.close();
    write(error instanceof Error ? `Erro inesperado: ${error.message}` : 'Erro inesperado.');
    process.exitCode = 1;
    return 1;
  }

  process.exitCode = 0;
  return 0;
}

const exitCode = await main();
process.exitCode = exitCode;
