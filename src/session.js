/**
 * Ciclo de interação da consola (REPL).
 *
 * A sessão é independente dos streams reais para poder ser exercitada em testes
 * com streams falsos, sem processos filhos.
 */

import { createInterface } from 'node:readline';

import { evaluate, isExitCommand } from './calculator.js';

/** Prompt apresentado apenas quando a entrada é um terminal interativo. */
export const DEFAULT_PROMPT = '> ';

/** Mensagem apresentada ao terminar por comando explícito. */
export const GOODBYE_MESSAGE = 'Até breve!';

/**
 * Processa uma linha: devolve o texto a apresentar e se a sessão deve terminar.
 *
 * @param {string} line
 * @returns {{ exit: boolean, output: string | null }}
 */
export function handleLine(line) {
  const text = typeof line === 'string' ? line.trim() : '';

  if (text === '') {
    // Linhas vazias não calculam nada e não terminam a sessão.
    return { exit: false, output: null };
  }

  if (isExitCommand(text)) {
    return { exit: true, output: GOODBYE_MESSAGE };
  }

  const result = evaluate(text);
  return { exit: false, output: result.ok ? result.text : result.message };
}

/**
 * Corre o ciclo de leitura-avaliação-impressão até "sair" ou EOF (Ctrl+D).
 *
 * @param {object} [options]
 * @param {import('node:stream').Readable} [options.input]
 * @param {import('node:stream').Writable} [options.output]
 * @param {string} [options.prompt] prompt; por omissão só é usado em TTY
 * @returns {Promise<number>} código de saída (0 em terminação limpa)
 */
export async function runSession({ input = process.stdin, output = process.stdout, prompt } = {}) {
  const activePrompt = prompt ?? (input.isTTY ? DEFAULT_PROMPT : '');
  const rl = createInterface({ input, crlfDelay: Infinity, terminal: false });

  if (activePrompt !== '') {
    output.write(activePrompt);
  }

  for await (const line of rl) {
    const { exit, output: text } = handleLine(line);

    if (text !== null) {
      output.write(`${text}\n`);
    }
    if (exit) {
      rl.close();
      return 0;
    }
    if (activePrompt !== '') {
      output.write(activePrompt);
    }
  }

  // EOF: terminação limpa sem mensagem adicional.
  return 0;
}
