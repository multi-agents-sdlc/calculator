/**
 * Caso de uso: avaliar uma linha de entrada da calculadora.
 *
 * Encadeia parser -> operação -> formatação e traduz qualquer falha de domínio
 * numa mensagem de utilizador, mantendo a aplicação disponível para novo cálculo.
 */

import { toUserMessage } from './errors.js';
import { applyOperation, formatNumber } from './operations.js';
import { parseExpression } from './parser.js';

/** Comandos aceites para terminar a aplicação. */
export const EXIT_COMMANDS = Object.freeze(['sair', 'exit', 'quit', 'q']);

/**
 * @param {string} input
 * @returns {boolean}
 */
export function isExitCommand(input) {
  if (typeof input !== 'string') {
    return false;
  }
  return EXIT_COMMANDS.includes(input.trim().toLowerCase());
}

/**
 * @param {string} input linha introduzida pelo utilizador
 * @returns {{ ok: true, value: number, text: string }
 *          | { ok: false, error: { code: string, meta: Record<string, unknown> }, message: string }}
 */
export function evaluate(input) {
  const parsed = parseExpression(input);

  if (!parsed.ok) {
    return { ok: false, error: parsed.error, message: toUserMessage(parsed.error) };
  }

  const { left, operator, right } = parsed.value;
  const outcome = applyOperation(operator, left, right);

  if (!outcome.ok) {
    return { ok: false, error: outcome.error, message: toUserMessage(outcome.error) };
  }

  return { ok: true, value: outcome.value, text: formatNumber(outcome.value) };
}
