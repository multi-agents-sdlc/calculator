import { createInterface } from 'node:readline';
import process from 'node:process';
import { createCalculatorSession } from '../application/calculator-session.js';

/**
 * Corre a sessão interativa, lendo linhas de `stdin` e escrevendo em `stdout`.
 *
 * O histórico vive na sessão criada aqui (uma por execução) e nunca é
 * persistido: ao terminar — por EOF/Ctrl+D, `exit`/`quit` ou interrupção —
 * nada é escrito para o filesystem nem para variáveis de ambiente.
 *
 * @param {object} [options]
 * @param {import('node:stream').Readable} [options.stdin]
 * @param {import('node:stream').Writable} [options.stdout]
 * @param {ReturnType<typeof createCalculatorSession>} [options.session]
 * @returns {Promise<number>} código de saída do último comando processado.
 */
export async function runCli({
  stdin = process.stdin,
  stdout = process.stdout,
  session = createCalculatorSession()
} = {}) {
  const reader = createInterface({ input: stdin, crlfDelay: Infinity, terminal: false });
  let exitCode = 0;

  try {
    for await (const line of reader) {
      const outcome = session.execute(line);
      for (const text of outcome.output) {
        stdout.write(`${text}\n`);
      }
      exitCode = outcome.exitCode ?? 0;
      if (outcome.shouldExit === true) {
        break;
      }
    }
  } finally {
    reader.close();
  }

  return exitCode;
}
