/**
 * Interface de terminal. Não aplica regras de negócio: só lê linhas, delega na
 * sessão e imprime as linhas devolvidas, voltando sempre a apresentar o prompt.
 */

import { createInterface } from 'node:readline';

import { CalculationSession } from './session.js';

export const PROMPT = '> ';
export const SESSION_CLOSED_MESSAGE = 'Sessão terminada.';

/**
 * Arranca o ciclo leitura → execução → impressão do terminal.
 *
 * @param {{input?: NodeJS.ReadableStream, output?: {write(chunk: string): unknown}, session?: CalculationSession, prompt?: string}} [options]
 * @returns {Promise<CalculationSession>} Resolve quando a sessão termina.
 */
export function startCli(options = {}) {
  const {
    input = process.stdin,
    output = process.stdout,
    session = new CalculationSession(),
    prompt = PROMPT,
  } = options;

  const readline = createInterface({
    input,
    output: /** @type {any} */ (output),
    terminal: Boolean(/** @type {any} */ (input).isTTY),
  });

  const writePrompt = () => {
    output.write(prompt);
  };

  return new Promise((resolve) => {
    writePrompt();

    readline.on('line', (line) => {
      const outcome = session.execute(line);

      if (outcome.kind === 'exit') {
        readline.close();
        return;
      }

      for (const text of outcome.lines) {
        output.write(`${text}\n`);
      }

      writePrompt();
    });

    readline.on('close', () => {
      output.write(`\n${SESSION_CLOSED_MESSAGE}\n`);
      resolve(session);
    });
  });
}
