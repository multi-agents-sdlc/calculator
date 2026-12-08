/**
 * Ciclo de execução interativo.
 *
 * Responsabilidades:
 * - ler tentativas sucessivas do canal de entrada;
 * - garantir que a sessão continua após qualquer erro (o processo só termina
 *   por comando explícito do utilizador);
 * - não manter estado entre tentativas (nenhum erro contamina a tentativa seguinte).
 *
 * O canal é injetado, o que permite testar o ciclo sem `stdin` real.
 */

import {
  failureOutcome,
  handleInputLine,
  silentLogger,
  type Logger,
  type Outcome,
} from "../application/process-calculation.js";

export interface SessionChannel {
  /** Devolve a próxima linha ou `null` quando a entrada terminou. */
  read(): Promise<string | null>;
  write(line: string): void;
}

export const EXIT_COMMANDS = ["sair", "exit", "quit"] as const;

export const FAREWELL_MESSAGE = "Sessão terminada. Até breve!";

export type ExitReason = "command" | "end-of-input";

export interface SessionSummary {
  readonly attempts: number;
  readonly results: number;
  readonly errors: number;
  readonly exitedBy: ExitReason;
}

export interface SessionOptions {
  readonly logger?: Logger;
  /** Substituível em testes; por omissão usa a fronteira de erro real. */
  readonly processInput?: (line: string) => Outcome;
  readonly farewellMessage?: string;
}

export function isExitCommand(line: string): boolean {
  const normalized = line.trim().toLowerCase();
  return (EXIT_COMMANDS as readonly string[]).includes(normalized);
}

/** Executa o processamento de uma tentativa sem permitir que algo escape. */
function runAttempt(
  processInput: (line: string) => Outcome,
  line: string,
  logger: Logger,
): Outcome {
  try {
    return processInput(line);
  } catch (error) {
    // Segunda barreira: mesmo com um processador defeituoso, o ciclo continua.
    return failureOutcome(error, logger);
  }
}

export async function runCalculatorSession(
  channel: SessionChannel,
  options: SessionOptions = {},
): Promise<SessionSummary> {
  const logger = options.logger ?? silentLogger;
  const processInput = options.processInput ?? ((line: string) => handleInputLine(line, logger));

  let attempts = 0;
  let results = 0;
  let errors = 0;

  for (;;) {
    const line = await channel.read();

    if (line === null) {
      return { attempts, results, errors, exitedBy: "end-of-input" };
    }

    if (isExitCommand(line)) {
      channel.write(options.farewellMessage ?? FAREWELL_MESSAGE);
      return { attempts, results, errors, exitedBy: "command" };
    }

    attempts += 1;
    const outcome = runAttempt(processInput, line.trim(), logger);

    if (outcome.status === "ok") {
      results += 1;
      channel.write(`= ${outcome.message}`);
    } else {
      errors += 1;
      channel.write(outcome.message);
    }
  }
}
