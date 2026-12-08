import type { Interface } from 'node:readline';
import type { SessionIO } from './session.js';

export interface SessionOutput {
  write(chunk: string): unknown;
}

/**
 * Adapta uma interface de `readline` à porta `SessionIO`.
 *
 * As linhas recebidas antes de haver leitura pendente ficam em buffer e, quando
 * a entrada fecha (EOF), as leituras pendentes e futuras recebem `null` — o que
 * permite encerrar a sessão de forma controlada, sem exceções.
 */
export function createReadlineSessionIO(rl: Interface, out: SessionOutput): SessionIO {
  const buffered: string[] = [];
  const waiting: Array<(line: string | null) => void> = [];
  let closed = false;

  rl.on('line', (line: string) => {
    const resolve = waiting.shift();

    if (resolve === undefined) {
      buffered.push(line);
      return;
    }

    resolve(line);
  });

  rl.on('close', () => {
    closed = true;

    while (waiting.length > 0) {
      waiting.shift()?.(null);
    }
  });

  return {
    readLine(prompt: string): Promise<string | null> {
      out.write(prompt);

      const nextLine = buffered.shift();

      if (nextLine !== undefined) {
        return Promise.resolve(nextLine);
      }

      if (closed) {
        return Promise.resolve(null);
      }

      return new Promise<string | null>((resolve) => {
        waiting.push(resolve);
      });
    },
    write(chunk: string): void {
      out.write(chunk);
    },
  };
}
