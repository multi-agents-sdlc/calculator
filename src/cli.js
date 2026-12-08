/**
 * CLI da calculadora — o ponto de entrada único previsto no pressuposto da task.
 *
 * A sessão mantém-se aberta após qualquer erro: o utilizador corrige a entrada
 * e tenta novamente sem reiniciar. As mensagens vêm exclusivamente do catálogo
 * (`src/errors.js`); a CLI não redige texto de erro próprio.
 */

import { createInterface } from "node:readline";
import { pathToFileURL } from "node:url";

import { SUPPORTED_OPERATORS_TEXT, messageFor, ERROR_CODES } from "./errors.js";
import { CalculatorSession } from "./session.js";

/**
 * Formata o resultado para apresentação.
 * @param {number} result
 * @returns {string}
 */
export function formatResult(result) {
  return `Resultado: ${result}`;
}

/**
 * Arranca a CLI interativa.
 * @param {{ input?: NodeJS.ReadableStream, output?: NodeJS.WritableStream }} [streams]
 * @returns {Promise<void>}
 */
export async function runCli(streams = {}) {
  const input = streams.input ?? process.stdin;
  const output = streams.output ?? process.stdout;
  const session = new CalculatorSession();

  const rl = createInterface({ input, output, terminal: Boolean(streams.input === undefined) });

  output.write(
    `Calculadora (operadores válidos: ${SUPPORTED_OPERATORS_TEXT}). Primas Ctrl+C para sair.\n`,
  );

  /** @type {{ left?: string, operator?: string }} */
  const pending = {};

  for await (const rawLine of rl) {
    const line = rawLine.trim();

    if (line === "") {
      continue;
    }

    if (pending.left === undefined) {
      pending.left = rawLine;
      output.write("Operador: ");
      continue;
    }

    if (pending.operator === undefined) {
      pending.operator = rawLine;

      // O operador é validado antes de pedir o segundo operando, para dar
      // feedback imediato (e para o erro ficar visível nessa tentativa).
      const outcome = session.submit(pending.left, pending.operator, "");
      if (!outcome.ok && outcome.error.code !== ERROR_CODES.OPERAND_EMPTY) {
        output.write(`${outcome.error.message}\n`);
        pending.left = undefined;
        pending.operator = undefined;
        output.write("Primeiro operando: ");
        continue;
      }

      output.write("Segundo operando: ");
      continue;
    }

    const outcome = session.submit(pending.left, pending.operator, rawLine);
    pending.left = undefined;
    pending.operator = undefined;

    output.write(outcome.ok ? `${formatResult(outcome.result)}\n` : `${outcome.error.message}\n`);
    output.write("Primeiro operando: ");
  }

  rl.close();
}

/** Mensagem segura para falhas inesperadas da própria CLI. */
export function unexpectedFailureMessage() {
  return messageFor(ERROR_CODES.UNEXPECTED);
}

const isDirectRun =
  typeof process !== "undefined" &&
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  runCli().catch(() => {
    // Nunca expor stack trace: falha inesperada → mensagem do catálogo.
    process.stderr.write(`${unexpectedFailureMessage()}\n`);
    process.exitCode = 1;
  });
}
