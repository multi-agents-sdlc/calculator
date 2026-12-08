/**
 * Ponto de entrada da calculadora interativa.
 *
 * A terminação só acontece por ação explícita do utilizador
 * (comando `sair`/`exit`/`quit`) ou por fim de entrada (EOF).
 */

import { createInterface } from "node:readline";

import { consoleLogger } from "../application/process-calculation.js";
import { runCalculatorSession, type SessionChannel } from "./session.js";

const PROMPT = "> ";

const WELCOME_MESSAGE = [
  'Calculadora — introduza a operação como "operando operador operando" (exemplo: 2 + 3).',
  'Operadores suportados: + - * /. Escreva "sair" para terminar.',
].join("\n");

function createTerminalChannel(): { channel: SessionChannel; close: () => void } {
  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: process.stdin.isTTY === true,
  });

  const lines = readline[Symbol.asyncIterator]();

  const channel: SessionChannel = {
    read: async () => {
      process.stdout.write(PROMPT);
      const next = await lines.next();
      if (next.done === true) {
        process.stdout.write("\n");
        return null;
      }
      return String(next.value);
    },
    write: (line) => {
      process.stdout.write(`${line}\n`);
    },
  };

  return { channel, close: () => readline.close() };
}

async function main(): Promise<void> {
  const { channel, close } = createTerminalChannel();
  process.stdout.write(`${WELCOME_MESSAGE}\n`);

  try {
    await runCalculatorSession(channel, { logger: consoleLogger });
  } catch (error) {
    // Última barreira: nunca expor detalhes técnicos ao utilizador.
    consoleLogger.error("Falha inesperada na sessão da calculadora.", error);
    process.stdout.write("Ocorreu um problema inesperado. Tente novamente.\n");
    process.exitCode = 1;
  } finally {
    close();
  }
}

void main();
