import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

import { createCalculatorSession } from './calculator.js';
import { formatResult } from './format.js';

/**
 * Arranca o REPL da calculadora.
 *
 * A sessão permanece viva depois de qualquer erro: uma entrada inválida apenas
 * imprime a mensagem de erro e volta a pedir outra expressão, sem reiniciar o
 * processo nem apresentar stack trace.
 *
 * @param {{ input?: NodeJS.ReadableStream, output?: NodeJS.WritableStream }} [options]
 */
export function startCli({ input = process.stdin, output = process.stdout } = {}) {
  const session = createCalculatorSession();
  output.write(
    'Calculadora — introduza uma expressão (ex.: 7 + 3). Ctrl+D para sair.\n',
  );

  const rl = createInterface({ input, crlfDelay: Infinity });

  rl.on('line', (line) => {
    output.write(`${formatResult(session.submit(line))}\n`);
  });

  return rl;
}

const entryPoint = process.argv[1];
if (entryPoint !== undefined && import.meta.url === pathToFileURL(entryPoint).href) {
  startCli();
}
