import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

import { createSession } from './session.js';

const BANNER = 'Calculadora. Escreve help para ver os comandos e exit para sair.';
const PROMPT = '> ';

/**
 * REPL da calculadora. Toda a lógica vive em `createSession()`, pelo que o
 * transporte (stdin/stdout) pode ser substituído em testes.
 */
export async function main({ input = process.stdin, output = process.stdout } = {}) {
  const session = createSession();
  output.write(`${BANNER}\n`);

  const readline = createInterface({ input, output, prompt: PROMPT });
  readline.prompt();

  for await (const line of readline) {
    const result = session.run(line);
    if (result.output) output.write(`${result.output}\n`);

    if (result.done) {
      readline.close();
      process.exitCode = result.exitCode;
      return result;
    }

    readline.prompt();
  }

  return { output: '', exitCode: 0 };
}

const entryPoint = process.argv[1] ? fileURLToPath(import.meta.url) === process.argv[1] : false;
if (entryPoint) await main();
