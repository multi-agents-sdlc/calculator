#!/usr/bin/env node
import { createInterface } from 'node:readline';
import { runConsole } from './console/console-app.js';

/**
 * Ponto de entrada da calculadora de consola.
 *
 * Sem autenticação, sem rede e sem acesso a ficheiros: apenas stdin/stdout.
 * Termina com código 0 no comando "sair" ou em EOF (Ctrl+D).
 */
const isInteractive = Boolean(process.stdin.isTTY);

const readline = createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: isInteractive,
});

/** @returns {AsyncGenerator<string>} */
async function* readLines() {
  for await (const line of readline) {
    yield line;
  }
}

try {
  const exitCode = await runConsole({
    input: readLines(),
    output: (message) => process.stdout.write(`${message}\n`),
    promptOutput: (prompt) => {
      if (isInteractive) process.stdout.write(prompt);
    },
  });
  readline.close();
  process.exitCode = exitCode;
} catch (error) {
  readline.close();
  process.stderr.write(`Erro inesperado: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
