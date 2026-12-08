#!/usr/bin/env node
/**
 * Ponto de entrada de terminal da calculadora.
 *
 * Liga a sessão a `readline` e garante os requisitos de encerramento:
 *   - comando de saída → mensagem de encerramento e código 0;
 *   - EOF na entrada padrão → encerramento controlado e código 0;
 *   - nenhuma situação imprime stack trace.
 */

import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

import { CalculatorSession } from './session.js';

export const EXIT_CODE_SUCCESS = 0;
export const EXIT_CODE_FAILURE = 1;

/**
 * Executa a calculadora ligada aos streams indicados.
 *
 * @param {object} [options]
 * @param {NodeJS.ReadableStream} [options.input] entrada de linhas
 * @param {{ write: (chunk: string) => unknown }} [options.output] saída de texto
 * @returns {Promise<number>} código de saída do processo
 */
export function runCli({ input = process.stdin, output = process.stdout } = {}) {
  return new Promise((resolve) => {
    const session = new CalculatorSession({
      write: (line) => {
        output.write(`${line}\n`);
      },
    });

    const rl = createInterface({ input, crlfDelay: Infinity });
    let settled = false;

    const settle = (code) => {
      if (settled) {
        return;
      }

      settled = true;

      try {
        rl.close();
      } catch {
        // O interface pode já estar fechado (EOF); o encerramento é o mesmo.
      }

      resolve(code);
    };

    session.start();

    rl.on('line', (line) => {
      if (settled) {
        return;
      }

      const { done } = session.handleLine(line);

      if (done) {
        settle(EXIT_CODE_SUCCESS);
      }
    });

    rl.on('close', () => {
      if (settled) {
        return;
      }

      session.end('eof');
      settle(EXIT_CODE_SUCCESS);
    });

    rl.on('SIGINT', () => {
      session.end('exit');
      settle(EXIT_CODE_SUCCESS);
    });
  });
}

function isEntryPoint() {
  const entry = process.argv[1];

  if (!entry) {
    return false;
  }

  try {
    return pathToFileURL(entry).href === import.meta.url;
  } catch {
    return false;
  }
}

if (isEntryPoint()) {
  runCli()
    .then((code) => {
      process.exitCode = code;
    })
    .catch(() => {
      process.stderr.write('Ocorreu um erro inesperado na calculadora.\n');
      process.exitCode = EXIT_CODE_FAILURE;
    });
}
