#!/usr/bin/env node
/**
 * Ponto de entrada do terminal.
 *
 * Camada fina: lê linhas, delega na sessão/interpretador e imprime texto simples.
 * O prompt volta sempre a estar disponível, mesmo após erros de utilizador.
 */

import { createInterface } from 'node:readline';
import { CalculatorSession } from './session.js';
import { createCommandRouter } from './commands.js';

const session = new CalculatorSession();
const run = createCommandRouter(session);

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: Boolean(process.stdin.isTTY),
});

process.stdout.write('Calculadora de terminal. Usa :history para consultar o histórico e :help para ajuda.\n');

rl.setPrompt('> ');
rl.prompt();

rl.on('line', (line) => {
  let outcome;

  try {
    outcome = run(line);
  } catch (error) {
    outcome = {
      ok: false,
      lines: [`Ocorreu um erro inesperado ao processar a linha: ${error instanceof Error ? error.message : String(error)}`],
    };
  }

  for (const outputLine of outcome.lines) {
    process.stdout.write(`${outputLine}\n`);
  }

  if (outcome.exit) {
    rl.close();
    return;
  }

  rl.prompt();
});
