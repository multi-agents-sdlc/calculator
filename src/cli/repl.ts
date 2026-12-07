/**
 * Adaptador de terminal: lê linhas, entrega-as à sessão e imprime o resultado.
 */

import { createInterface } from 'node:readline';
import type { Readable, Writable } from 'node:stream';

import { CalculatorSession } from '../application/calculatorSession.js';

export const PROMPT = '> ';

const WELCOME_MESSAGE = 'Calculadora de terminal. Escreve "help" para ver os comandos.';

export interface ReplOptions {
  readonly input?: Readable;
  readonly output?: Writable;
  readonly session?: CalculatorSession;
}

/**
 * Arranca a sessão interativa até o utilizador sair (comando `quit`) ou o
 * stream de entrada terminar.
 */
export async function startRepl(options: ReplOptions = {}): Promise<void> {
  const input = options.input ?? process.stdin;
  const output = options.output ?? process.stdout;
  const session = options.session ?? new CalculatorSession();

  const writeLines = (lines: readonly string[]): void => {
    for (const line of lines) {
      output.write(`${line}\n`);
    }
  };

  const readline = createInterface({ input, output, prompt: PROMPT });

  writeLines([WELCOME_MESSAGE]);
  readline.prompt();

  for await (const line of readline) {
    const outcome = session.submit(line);

    if (outcome.type === 'quit') {
      break;
    }

    writeLines(outcome.lines);
    readline.prompt();
  }

  readline.close();
}
