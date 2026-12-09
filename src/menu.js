/**
 * Ligação da sessão da calculadora a streams (stdin/stdout por omissão).
 */

import { createInterface } from 'node:readline';
import { createSession } from './session.js';

/**
 * Cria a aplicação de consola.
 *
 * @param {{
 *   input: NodeJS.ReadableStream,
 *   output: NodeJS.WritableStream,
 *   createInterface?: typeof createInterface,
 * }} options
 */
export function createCalculatorApp({ input, output, createInterface: createInterfaceFn = createInterface }) {
  const rl = createInterfaceFn({ input, output, terminal: false });
  const session = createSession({ write: (text) => output.write(text) });

  let finished = false;
  let resolveDone;
  const done = new Promise((resolve) => {
    resolveDone = resolve;
  });

  rl.on('line', (line) => {
    const { status } = session.submit(line);
    if (status === 'exited') {
      finished = true;
      rl.close();
    }
  });

  rl.on('close', () => {
    if (!finished) {
      // EOF (Ctrl+D) ou stream fechado: saída limpa, sem stack trace.
      output.write('\n');
    }
    resolveDone();
  });

  return {
    /** Arranca a aplicação escrevendo o menu inicial. */
    start() {
      session.start();
    },
    /** Fecha a interface de leitura (usado em testes e em sinais externos). */
    close() {
      rl.close();
    },
    /** Resolve quando a aplicação termina. */
    done,
    /** Sessão subjacente, útil para testes e diagnóstico. */
    session,
  };
}
