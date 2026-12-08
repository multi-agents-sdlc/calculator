/**
 * Ligação da sessão ao terminal real: readline sobre stdin/stdout, encerramento
 * controlado com código 0 e libertação do input (sem handles pendentes).
 */

import readline from 'node:readline';

import { CalculatorSession } from './session.js';

/**
 * @param {object} [options]
 * @param {NodeJS.ReadableStream & { isTTY?: boolean, pause?: () => unknown }} [options.input]
 * @param {{ write: (chunk: string) => unknown, isTTY?: boolean }} [options.output]
 * @param {(line: string) => void} [options.onLine] observador opcional de cada linha lida
 * @param {(code: number) => void} [options.setExitCode] efeito de fim de processo
 * @param {boolean} [options.interactive] mostra o prompt (por omissão em TTY)
 * @param {(operation: string, operands: number[]) => number} [options.calculation]
 * @returns {{ session: CalculatorSession, rl: readline.Interface, close: (code?: number) => void }}
 */
export function runCli({
  input = process.stdin,
  output = process.stdout,
  onLine,
  setExitCode = (code) => {
    process.exitCode = code;
  },
  interactive = Boolean(output.isTTY && input.isTTY),
  calculation,
} = {}) {
  const session = new CalculatorSession({ output, interactive, ...(calculation ? { calculation } : {}) });
  const rl = readline.createInterface({ input, output, terminal: false, crlfDelay: Infinity });

  let finished = false;

  const close = (code = 0) => {
    if (finished) {
      return;
    }

    finished = true;
    const outcome = session.finish();
    setExitCode(code ?? outcome.exitCode ?? 0);
    rl.close();

    if (typeof input.pause === 'function') {
      input.pause();
    }
  };

  session.start();

  rl.on('line', (line) => {
    if (finished) {
      return;
    }

    if (typeof onLine === 'function') {
      onLine(line);
    }

    const outcome = session.handleLine(line);

    if (outcome.action === 'exit') {
      close(outcome.exitCode ?? 0);
    }
  });

  // Fim do input (EOF/Ctrl+D) encerra a sessão de forma limpa, com código 0.
  rl.on('close', () => {
    close(0);
  });

  return { session, rl, close };
}
