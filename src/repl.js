/**
 * Interface de consola (linha de comandos).
 *
 * Formato de submissão: `<valor> <operador> <valor>` (ex.: `2 + 3`).
 * Erros de validação são apresentados e a sessão continua a aceitar submissões.
 */

import { createInterface } from 'node:readline';

import { createCalculatorSession } from './session.js';

export const WELCOME_MESSAGE =
  'Calculadora. Formato: <valor> <operador> <valor> (ex.: 2 + 3). Escreve "sair" para terminar.';

export const FAREWELL_MESSAGE = 'Sessão terminada.';

export const FORMAT_MESSAGE =
  'Formato inválido. Usa: <valor> <operador> <valor> (ex.: 2 + 3).';

const EXIT_COMMANDS = new Set(['sair', 'exit', 'quit']);

/**
 * @param {string} line
 * @returns {boolean}
 */
export function isExitCommand(line) {
  return EXIT_COMMANDS.has(String(line ?? '').trim().toLowerCase());
}

/**
 * @param {string} line
 * @returns {{ left?: string, operator?: string, right?: string, formatError?: string }}
 */
export function parseSubmission(line) {
  const text = typeof line === 'string' ? line : '';
  const tokens = text.trim().split(/\s+/).filter((token) => token.length > 0);

  if (tokens.length > 3) {
    return { formatError: FORMAT_MESSAGE };
  }

  const [left, operator, right] = tokens;
  return { left, operator, right };
}

/**
 * Processa uma linha e devolve o texto a apresentar.
 *
 * @param {string} line
 * @param {ReturnType<typeof createCalculatorSession>} [session]
 * @returns {string}
 */
export function respondTo(line, session = createCalculatorSession()) {
  const parsed = parseSubmission(line);

  if (parsed.formatError) {
    return `ERRO: ${parsed.formatError}`;
  }

  const result = session.submit(parsed);

  if (!result.ok) {
    return `ERRO: ${result.message}`;
  }

  return `${result.input.left} ${result.input.operator} ${result.input.right} = ${result.display}`;
}

/**
 * Corre a sessão interativa até ao fim da entrada ou a um comando de saída.
 * Nunca lança: problemas inesperados são convertidos em mensagem amigável.
 *
 * @param {{
 *   input?: NodeJS.ReadableStream,
 *   output?: NodeJS.WritableStream,
 *   session?: ReturnType<typeof createCalculatorSession>,
 *   prompt?: string,
 * }} [options]
 * @returns {Promise<{ submissions: number, errors: number }>}
 */
export async function runRepl({
  input = process.stdin,
  output = process.stdout,
  session = createCalculatorSession(),
  prompt = '> ',
} = {}) {
  const stats = { submissions: 0, errors: 0 };
  const rl = createInterface({ input, output, terminal: false, crlfDelay: Infinity });

  output.write(`${WELCOME_MESSAGE}\n`);
  output.write(prompt);

  try {
    for await (const line of rl) {
      if (isExitCommand(line)) {
        output.write(`${FAREWELL_MESSAGE}\n`);
        break;
      }

      const response = respondTo(line, session);
      stats.submissions += 1;
      if (response.startsWith('ERRO:')) {
        stats.errors += 1;
      }

      output.write(`${response}\n`);
      output.write(prompt);
    }
  } finally {
    rl.close();
  }

  return stats;
}
