#!/usr/bin/env node
/**
 * Interface de terminal da calculadora.
 *
 * Imprime o resultado de cada cálculo no formato normal e suporta o comando
 * `history` (opcionalmente `history <posição>`) para consultar a sessão.
 */

import { createInterface } from 'node:readline';
import { pathToFileURL } from 'node:url';

import { HISTORY_COMMAND_NAME } from './calculator/commands.js';
import { CalculatorSession } from './calculator/session.js';

/**
 * @param {{input?: NodeJS.ReadableStream, output?: NodeJS.WritableStream}} [options]
 * @returns {Promise<void>}
 */
export async function runCli({ input = process.stdin, output = process.stdout } = {}) {
  const session = new CalculatorSession();
  const rl = createInterface({ input, output, terminal: false });

  output.write(
    `Calculadora de terminal. Introduz uma expressão, "${HISTORY_COMMAND_NAME}" para o histórico ou "exit" para sair.\n`,
  );

  for await (const line of rl) {
    if (line.trim() === '') {
      continue;
    }

    let result;
    try {
      result = session.execute(line);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      output.write(`Erro inesperado: ${message}\n`);
      continue;
    }

    if (result.kind === 'exit') {
      rl.close();
      break;
    }

    for (const outputLine of result.lines) {
      output.write(`${outputLine}\n`);
    }
  }
}

const entryPoint = process.argv[1];

if (entryPoint !== undefined && import.meta.url === pathToFileURL(entryPoint).href) {
  await runCli();
}
