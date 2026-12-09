/**
 * Ciclo de interação da calculadora de consola.
 *
 * Responsabilidades:
 * - ler linhas, interpretar o comando de saída e apresentar resultados/erros;
 * - manter a sessão viva depois de um erro;
 * - isolar I/O para permitir testes sem consola real (`runSession` recebe os
 *   streams), mantendo um único ponto de decisão (`processLine`).
 */

import { createInterface } from "node:readline";

import { formatNumber } from "./format.js";
import { messageFor } from "./messages.js";
import { calculate } from "./operations.js";
import { parseExpression } from "./parser.js";

/** Comando que termina a sessão (também termina com EOF/Ctrl+D). */
export const EXIT_COMMAND = "sair";

/** Mensagem final do ciclo de interação. */
export const FAREWELL_MESSAGE = "Até breve!";

/** Tipos de desfecho possíveis para uma linha introduzida. */
export const OutcomeType = Object.freeze({
  RESULT: "result",
  ERROR: "error",
  EXIT: "exit",
});

/**
 * Interpreta uma linha e decide o que apresentar. Não escreve nada.
 * @param {string} line
 * @returns {{ type: "result", value: number, display: string }
 *   | { type: "error", error: import("./result.js").CalculationError, message: string }
 *   | { type: "exit" }}
 */
export function processLine(line) {
  const trimmed = String(line ?? "").trim();

  if (trimmed.toLowerCase() === EXIT_COMMAND) {
    return { type: OutcomeType.EXIT };
  }

  const parsed = parseExpression(trimmed);

  if (!parsed.ok) {
    return { type: OutcomeType.ERROR, error: parsed.error, message: messageFor(parsed.error) };
  }

  const { left, operator, right } = parsed.value;
  const calculated = calculate(left, operator, right);

  if (!calculated.ok) {
    return { type: OutcomeType.ERROR, error: calculated.error, message: messageFor(calculated.error) };
  }

  return {
    type: OutcomeType.RESULT,
    value: calculated.value,
    display: formatNumber(calculated.value),
  };
}

/**
 * Executa o ciclo de interação até ao comando de saída ou EOF.
 * @param {{ input: NodeJS.ReadableStream, output: NodeJS.WritableStream }} streams
 * @returns {Promise<number>} código de saída da aplicação
 */
export function runSession({ input, output }) {
  return new Promise((resolve) => {
    const rl = createInterface({ input, output, terminal: false });
    let finished = false;

    const finish = () => {
      if (finished) {
        return;
      }
      finished = true;
      output.write(`${FAREWELL_MESSAGE}\n`);
      resolve(0);
    };

    rl.on("line", (line) => {
      if (finished) {
        return;
      }

      const outcome = processLine(line);

      if (outcome.type === OutcomeType.EXIT) {
        rl.close();
        return;
      }

      output.write(`${outcome.type === OutcomeType.RESULT ? outcome.display : outcome.message}\n`);
    });

    rl.on("close", finish);
  });
}
