import { createInterface } from 'node:readline';
import { createReadlineSessionIO } from './cli/readline-io.js';
import type { SessionOutput } from './cli/readline-io.js';
import { runSession } from './cli/session.js';

const stdout: SessionOutput = {
  write(chunk: string) {
    process.stdout.write(chunk);
  },
};

/**
 * Arranque da aplicação: liga o terminal à sessão interactiva.
 */
export async function main(): Promise<number> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: process.stdin.isTTY === true,
    crlfDelay: Infinity,
  });

  try {
    return await runSession(createReadlineSessionIO(rl, stdout));
  } finally {
    rl.close();
  }
}

main()
  .then((exitCode) => {
    process.exitCode = exitCode;
  })
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Ocorreu um erro inesperado: ${message}\n`);
    process.exitCode = 1;
  });
