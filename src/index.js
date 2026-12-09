#!/usr/bin/env node
import { createInterface } from 'node:readline';
import { createCalculatorApp } from './app.js';

const EXIT_CODE_FAILURE = 1;

async function main() {
  const stdin = process.stdin;
  const stdout = process.stdout;

  const readline = createInterface({
    input: stdin,
    output: stdout,
    terminal: stdin.isTTY === true,
    crlfDelay: Infinity,
  });

  const app = createCalculatorApp({
    write: (text) => {
      stdout.write(text);
    },
  });

  readline.on('line', (line) => {
    app.handleLine(line);
  });

  // EOF (Ctrl+D) e/ou interface fechada terminam a aplicação de forma limpa.
  readline.on('close', () => {
    app.stop();
  });

  // Ctrl+C encerra a linha atual mas mantém a aplicação disponível para um novo
  // cálculo; o fecho do stdin continua a ser o sinal de término.
  readline.on('SIGINT', () => {
    app.stop();
    readline.close();
  });

  app.start();

  const exitCode = await app.completion;

  readline.close();
  stdout.write('', () => {
    process.exitCode = exitCode;
  });
}

main().catch((error) => {
  process.stderr.write(`Falha inesperada da aplicação: ${error?.message ?? error}\n`);
  process.exitCode = EXIT_CODE_FAILURE;
});
