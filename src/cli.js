#!/usr/bin/env node
/**
 * CLI mínima: lê expressões linha a linha e continua disponível após qualquer erro.
 * Uma expressão inválida imprime a mensagem de erro e o prompt volta a aparecer —
 * o processo não termina e não imprime stack traces.
 */

import { createInterface } from 'node:readline';

import { evaluateExpression, formatResult } from './application/evaluate-expression.js';

const PROMPT = '> ';
const EXIT_COMMANDS = new Set(['sair', 'exit', 'quit']);

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: Boolean(process.stdin.isTTY),
});

let finished = false;

function prompt() {
  if (finished) return;
  rl.setPrompt(PROMPT);
  rl.prompt();
}

rl.on('line', (line) => {
  const expression = line.trim();

  if (expression === '' || EXIT_COMMANDS.has(expression.toLowerCase())) {
    rl.close();
    return;
  }

  try {
    const result = evaluateExpression(expression);
    if (result.ok) {
      console.log(formatResult(result));
    } else {
      const position = result.position === undefined ? '' : ` (posição ${result.position})`;
      console.error(`${formatResult(result)}${position}`);
    }
  } catch {
    // Defesa em profundidade: a CLI nunca termina por causa de uma expressão.
    console.error('Erro inesperado ao avaliar a expressão. Tente novamente');
  } finally {
    prompt();
  }
});

rl.on('close', () => {
  finished = true;
  process.exitCode = 0;
});

prompt();
