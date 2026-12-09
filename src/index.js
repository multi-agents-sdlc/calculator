#!/usr/bin/env node
/**
 * Entrypoint da calculadora de consola.
 * Liga o ciclo do menu (src/cli.js) ao stdin/stdout reais.
 */

import { createInterface } from 'node:readline/promises';

import { runCalculator } from './cli.js';

async function main() {
  const readline = createInterface({ input: process.stdin, output: process.stdout });

  try {
    const exitCode = await runCalculator({
      ask: (question) => readline.question(question),
      print: (line) => console.log(line),
    });

    process.exitCode = exitCode;
  } catch (error) {
    // EOF no stdin (ex.: pipe fechado) não deve gerar um crash com stack trace.
    if (error && (error.code === 'ERR_USE_AFTER_CLOSE' || error.name === 'AbortError')) {
      process.exitCode = 0;
      return;
    }
    throw error;
  } finally {
    readline.close();
  }
}

await main();
