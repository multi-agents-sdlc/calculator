import { formatNumber } from '../domain/format.js';
import { messageForError } from '../domain/messages.js';
import { calculate } from '../domain/operations.js';
import { parseExpression } from '../domain/parser.js';

/** Comandos aceites para terminar a aplicacao (sem distinguir maiusculas). */
export const EXIT_COMMANDS = Object.freeze(['sair', 'exit', 'quit']);

export const PROMPT = '> ';

/**
 * @typedef {{ type: 'result', text: string, value: number }
 *   | { type: 'error', text: string, code: string }
 *   | { type: 'exit', text: string }
 *   | { type: 'empty', text: string }} Outcome
 */

/**
 * Cria uma sessao de calculadora sem qualquer dependencia de I/O: recebe uma
 * linha e devolve o que deve ser mostrado. Isso torna o ciclo testavel sem
 * processos, rede ou filesystem.
 *
 * @returns {{ handle: (rawLine: string) => Outcome }}
 */
export function createSession() {
  return {
    handle(rawLine) {
      const line = String(rawLine ?? '').trim();

      if (line === '') {
        return { type: 'empty', text: '' };
      }

      if (isExitCommand(line)) {
        return { type: 'exit', text: '' };
      }

      const parsed = parseExpression(line);

      if (!parsed.ok) {
        return errorOutcome(parsed.error.code);
      }

      const result = calculate(parsed.value);

      if (!result.ok) {
        return errorOutcome(result.error.code);
      }

      return { type: 'result', value: result.value, text: formatNumber(result.value) };
    },
  };
}

/**
 * @param {string} line
 * @returns {boolean}
 */
function isExitCommand(line) {
  return EXIT_COMMANDS.includes(line.toLowerCase());
}

/**
 * @param {string} code
 * @returns {Outcome}
 */
function errorOutcome(code) {
  return { type: 'error', code, text: messageForError(code) };
}
