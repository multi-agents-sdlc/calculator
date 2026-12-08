import { createInterface } from 'node:readline';

/**
 * Adapter de terminal para o contrato `SessionIo` usado pelo loop de sessão.
 *
 * Encapsula o `readline` para que `session.js` não dependa de `process.stdin`/
 * `process.stdout`. `close()` liberta o interface, garantindo que o processo
 * termina de forma limpa sem input bloqueado.
 *
 * @param {{ input?: NodeJS.ReadableStream, output?: NodeJS.WritableStream }} [options]
 */
export function createTerminalIo({ input = process.stdin, output = process.stdout } = {}) {
  const rl = createInterface({ input, output, terminal: Boolean(input.isTTY) });
  let closed = false;

  const write = (text) => {
    if (!closed) output.write(text);
  };

  const writeLine = (text) => {
    write(`${text}\n`);
  };

  /**
   * Lê uma linha; resolve com `null` no fim do input ou após `close()`.
   * @returns {Promise<string | null>}
   */
  const readLine = () =>
    new Promise((resolve) => {
      if (closed) {
        resolve(null);
        return;
      }

      const cleanup = () => {
        rl.removeListener('line', onLine);
        rl.removeListener('close', onClose);
      };

      const onLine = (line) => {
        cleanup();
        resolve(line);
      };

      const onClose = () => {
        cleanup();
        resolve(null);
      };

      rl.once('line', onLine);
      rl.once('close', onClose);
    });

  const close = () => {
    if (closed) return;
    closed = true;
    rl.close();
  };

  return { write, writeLine, readLine, close };
}
