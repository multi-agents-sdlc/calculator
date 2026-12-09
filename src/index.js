#!/usr/bin/env node
import { stdin as input, stdout as output } from 'node:process';
import { createInterface } from 'node:readline/promises';

import { runCalculator } from './cli/calculatorCli.js';

async function main() {
  const readline = createInterface({ input, output });

  try {
    const exitCode = await runCalculator({
      ask: async (prompt) => {
        try {
          return await readline.question(prompt);
        } catch {
          // stdin fechado (Ctrl+D): tratado como fim de entrada.
          return null;
        }
      },
      write: (line) => {
        output.write(`${line}\n`);
      },
    });

    process.exitCode = exitCode;
  } finally {
    readline.close();
  }
}

main().catch((error) => {
  console.error('Erro inesperado:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
