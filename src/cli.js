#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora de terminal.
 *
 * Uso:
 *   node src/cli.js              # sessão interativa (REPL)
 *   node src/cli.js "2+3" "history"  # executa linhas passadas como argumentos
 */

import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

import { CalculatorSession } from './session.js';

const PROMPT = '> ';

/**
 * Corre uma sessão submetida linha a linha através de um stream de entrada.
 *
 * @param {object} [options]
 * @param {NodeJS.ReadableStream & { isTTY?: boolean }} [options.input]
 * @param {NodeJS.WritableStream} [options.output]
 * @returns {Promise<number>} Código de saída da última linha processada.
 */
export function startSession({ input = process.stdin, output = process.stdout } = {}) {
  const session = new CalculatorSession();
  const interactive = Boolean(/** @type {any} */ (input).isTTY);

  return new Promise((resolve) => {
    const rl = createInterface({ input, output, terminal: interactive });
    let exitCode = 0;

    if (interactive) {
      rl.setPrompt(PROMPT);
      rl.prompt();
    }

    rl.on('line', (line) => {
      const result = session.submit(line);
      for (const entry of result.lines) {
        output.write(`${entry}\n`);
      }
      exitCode = result.exitCode;

      if (result.shouldExit) {
        rl.close();
        return;
      }
      if (interactive) {
        rl.prompt();
      }
    });

    rl.on('close', () => {
      resolve(exitCode);
    });
  });
}

/**
 * Processa linhas fornecidas como argumentos da linha de comandos.
 *
 * @param {string[]} lines
 * @param {{ output?: NodeJS.WritableStream }} [options]
 * @returns {number} Código de saída da última linha processada.
 */
export function runLines(lines, { output = process.stdout } = {}) {
  const session = new CalculatorSession();
  let exitCode = 0;

  for (const line of lines) {
    const result = session.submit(line);
    for (const entry of result.lines) {
      output.write(`${entry}\n`);
    }
    exitCode = result.exitCode;
    if (result.shouldExit) {
      break;
    }
  }

  return exitCode;
}

const isMain = process.argv[1] ? import.meta.url === pathToFileURL(process.argv[1]).href : false;

if (isMain) {
  const args = process.argv.slice(2).filter((arg) => arg.length > 0);
  if (args.length > 0) {
    process.exitCode = runLines(args);
  } else {
    startSession().then((code) => {
      process.exitCode = code;
    });
  }
}
