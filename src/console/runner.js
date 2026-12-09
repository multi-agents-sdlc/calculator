import readline from 'node:readline';

import { createSession, PROMPT } from './session.js';

const INTERRUPTED_MESSAGE = 'Erro: falha inesperada ao ler a entrada. A terminar.';

/**
 * Corre o ciclo de consola: le linhas, escreve resultados/erros e devolve o
 * codigo de saida. Termina com 0 quando recebe o comando de saida ou EOF.
 *
 * @param {{ input?: NodeJS.ReadableStream, output?: NodeJS.WritableStream, interactive?: boolean }} [options]
 * @returns {Promise<number>}
 */
export async function runConsole({
  input = process.stdin,
  output = process.stdout,
  interactive = Boolean(/** @type {{ isTTY?: boolean }} */ (input).isTTY),
} = {}) {
  const session = createSession();
  const rl = readline.createInterface({ input, crlfDelay: Infinity, terminal: false });

  let exitCode = 0;

  rl.on('SIGINT', () => rl.close());

  if (interactive) {
    output.write(PROMPT);
  }

  try {
    for await (const line of rl) {
      const outcome = session.handle(line);

      if (outcome.text !== '') {
        output.write(`${outcome.text}\n`);
      }

      if (outcome.type === 'exit') {
        break;
      }

      if (interactive) {
        output.write(PROMPT);
      }
    }
  } catch {
    output.write(`${INTERRUPTED_MESSAGE}\n`);
    exitCode = 1;
  } finally {
    rl.close();
  }

  return exitCode;
}
