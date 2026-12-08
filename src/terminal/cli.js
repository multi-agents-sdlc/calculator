#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora em terminal.
 *
 * Lê comandos da entrada padrão linha a linha (menu numerado), executa os
 * cálculos e mantém a sessão activa até ao comando de saída ou até ao fim de
 * entrada (EOF). Erros de domínio e entradas inválidas são apresentados ao
 * utilizador, sem stack trace e sem terminar a sessão.
 */

import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

import { TerminalSession } from './session.js';

/**
 * Arranca a sessão interactiva.
 *
 * @param {{ input?: NodeJS.ReadableStream, output?: NodeJS.WritableStream }} [options]
 * @returns {{ session: TerminalSession, stop: (code?: number) => void }}
 */
export function run({ input = process.stdin, output = process.stdout } = {}) {
  /** @type {TerminalSession} */
  const session = new TerminalSession({
    write: (text) => {
      output.write(text);
    },
  });
  const readline = createInterface({
    input,
    output,
    terminal: false,
    historySize: 0,
    crlfDelay: Infinity,
  });

  let finished = false;

  /**
   * @param {number} [code]
   */
  const stop = (code = 0) => {
    if (finished) {
      return;
    }

    finished = true;
    process.exitCode = code;
    readline.close();

    // Liberta o handle da entrada padrão para que o processo termine mesmo que
    // o descritor continue aberto (por exemplo, num terminal interactivo).
    const handle = /** @type {{ unref?: () => void }} */ (input);
    if (input === process.stdin && typeof handle.unref === 'function') {
      handle.unref();
    }
  };

  session.start();

  readline.on('line', (line) => {
    session.handleLine(line);

    if (session.closed) {
      stop(0);
    }
  });

  readline.on('close', () => {
    if (finished) {
      return;
    }

    session.finish();
    stop(0);
  });

  return { session, stop };
}

const entryPoint = process.argv[1];

if (entryPoint !== undefined && import.meta.url === pathToFileURL(entryPoint).href) {
  run();
}
