/**
 * Sessão interactiva da calculadora.
 *
 * A sessão é a única responsável por manter o ciclo de vida: arranca com o
 * menu, processa comandos enquanto o utilizador não pedir para sair e nunca
 * termina por causa de um erro de input.
 */

import { CalculationError, calculate } from '../domain/operations.js';
import { cliError, fromCalculationError } from './errors.js';
import * as messages from './messages.js';
import { parseCommand } from './parseCommand.js';

/** Código de saída de uma sessão encerrada de forma controlada. */
export const EXIT_SUCCESS = 0;

export type OutputWriter = (chunk: string) => void;

export type LineOutcome = 'continue' | 'exit';

export class CalculatorSession {
  private readonly write: OutputWriter;
  private finished = false;

  constructor(write: OutputWriter) {
    this.write = write;
  }

  get hasFinished(): boolean {
    return this.finished;
  }

  /** Apresenta a mensagem de boas-vindas e o menu de ajuda. */
  start(): void {
    this.write(messages.welcome());
    this.write(messages.help());
  }

  /**
   * Processa uma linha do terminal.
   * Devolve `exit` apenas quando o utilizador pede para encerrar; qualquer erro
   * de input devolve `continue` para que a sessão permaneça activa.
   */
  handleLine(raw: string): LineOutcome {
    if (this.finished) {
      return 'exit';
    }

    const command = parseCommand(raw);

    switch (command.kind) {
      case 'exit':
        this.finished = true;
        this.write(messages.FAREWELL);
        return 'exit';
      case 'help':
        this.write(messages.help());
        return 'continue';
      case 'error':
        this.write(messages.formatError(command.error));
        return 'continue';
      case 'calculate': {
        const [left, right] = command.operands;
        try {
          const result = calculate(command.operation, left, right);
          this.write(messages.formatResult(command.operation, left, right, result));
        } catch (error) {
          if (error instanceof CalculationError) {
            this.write(messages.formatError(fromCalculationError(command.operation, error)));
          } else {
            this.write(messages.formatError(cliError('UNEXPECTED_ERROR')));
          }
        }
        return 'continue';
      }
    }
  }
}

export interface RunSessionOptions {
  /** Mostra o prompt antes de cada linha (desactivado em execuções não interactivas). */
  readonly prompt?: boolean;
}

/**
 * Corre a sessão sobre um iterável assíncrono de linhas e devolve o código de
 * saída do processo (0 em encerramento controlado).
 */
export async function runSession(
  lines: AsyncIterable<string>,
  write: OutputWriter,
  options: RunSessionOptions = {},
): Promise<number> {
  const session = new CalculatorSession(write);
  const showPrompt = options.prompt ?? false;
  const iterator = lines[Symbol.asyncIterator]();

  session.start();

  try {
    while (true) {
      if (showPrompt) {
        write(messages.PROMPT);
      }

      const next = await iterator.next();
      if (next.done) {
        write(messages.END_OF_INPUT);
        return EXIT_SUCCESS;
      }

      if (session.handleLine(next.value) === 'exit') {
        return EXIT_SUCCESS;
      }
    }
  } finally {
    await iterator.return?.(undefined);
  }
}
