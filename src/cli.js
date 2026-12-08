import { createInterface } from 'node:readline';
import process from 'node:process';
import { createSession } from './session.js';

/**
 * Liga a sessão da calculadora a stdin/stdout.
 *
 * A leitura é feita com `for await` sobre a interface de `readline`, o que
 * garante que:
 * - a aplicação regressa ao estado de espera após cada linha;
 * - ao receber o comando de encerramento o interface é fechado e a iteração
 *   termina, sem deixar o stdin bloqueado (nenhum recurso pendente).
 *
 * @param {{ input?: NodeJS.ReadableStream, output?: NodeJS.WritableStream }} [streams]
 * @returns {Promise<number>} Código de saída do processo.
 */
export async function startCli({ input = process.stdin, output = process.stdout } = {}) {
  const write = (line = '') => {
    output.write(`${line}\n`);
  };

  const session = createSession({ write });
  const rl = createInterface({
    input,
    output,
    terminal: Boolean(input.isTTY),
    historySize: 100,
  });

  session.start();

  try {
    for await (const line of rl) {
      if (session.handleLine(line) === 'exit') {
        break;
      }
    }
  } finally {
    if (session.isActive()) {
      session.endOfInput();
    }
    rl.close();
  }

  return 0;
}
