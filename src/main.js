#!/usr/bin/env node
import process from 'node:process';
import { createInterface } from 'node:readline';

import { DEFAULT_PROMPT, runRepl } from './repl.js';

/**
 * Ponto de entrada da calculadora de consola.
 *
 * Não requer autenticação, permissões especiais, rede nem acesso a ficheiros:
 * lê de stdin, escreve em stdout e termina com código 0 no comando de saída ou
 * em fim de entrada (Ctrl+D).
 */
async function main() {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: false,
    crlfDelay: Infinity,
  });

  try {
    return await runRepl({
      lines: rl,
      write: (text) => process.stdout.write(text),
      prompt: DEFAULT_PROMPT,
    });
  } finally {
    rl.close();
  }
}

const exitCode = await main();

if (process.stdout.isTTY) {
  // Em terminal interativo, o Ctrl+D não gera newline: fecha a linha do prompt.
  process.stdout.write('\n');
}

process.exitCode = exitCode;
