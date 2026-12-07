import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';
import { CalculatorSession } from './application/session.ts';

const PROMPT = '> ';

async function main(): Promise<number> {
  const session = new CalculatorSession();
  const terminal = createInterface({ input: stdin, output: stdout });

  try {
    for (;;) {
      let line: string;
      try {
        line = await terminal.question(PROMPT);
      } catch {
        // EOF (Ctrl+D): termina a sessão sem erro.
        return 0;
      }

      const response = session.handleInput(line);
      for (const output of response.lines) {
        stdout.write(`${output}\n`);
      }

      if (response.exit) {
        return 0;
      }
    }
  } finally {
    terminal.close();
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Erro inesperado: ${message}\n`);
    process.exitCode = 1;
  },
);
