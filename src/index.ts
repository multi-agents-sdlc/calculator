/**
 * Ponto de entrada da aplicacao de consola.
 *
 * Liga o caso de uso ao `stdin`/`stdout` reais. Falhas inesperadas sao
 * convertidas numa mensagem amigavel — nunca numa stack trace para o utilizador.
 */

import { createInterface } from 'node:readline';
import { stdin, stdout } from 'node:process';

import { runCalculator, type PromptIO } from './cli.js';
import { FAREWELL, INPUT_CLOSED, UNEXPECTED_ERROR } from './messages.js';

async function main(): Promise<number> {
  const reader = createInterface({ input: stdin, terminal: false });
  const lines = reader[Symbol.asyncIterator]();

  const io: PromptIO = {
    write(text: string): void {
      stdout.write(`${text}\n`);
    },
    async readLine(prompt: string): Promise<string | null> {
      stdout.write(prompt);
      const next = await lines.next();
      return next.done === true ? null : next.value;
    },
  };

  try {
    const outcome = await runCalculator(io);
    io.write(outcome === 'exit' ? FAREWELL : INPUT_CLOSED);
    return 0;
  } catch {
    io.write(UNEXPECTED_ERROR);
    return 1;
  } finally {
    reader.close();
  }
}

const exitCode = await main();
process.exitCode = exitCode;
