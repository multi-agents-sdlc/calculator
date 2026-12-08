/**
 * Interpretação de linhas introduzidas no terminal.
 *
 * Mantém a sessão utilizável em todos os cenários: qualquer erro de utilizador
 * produz uma mensagem em texto simples e devolve o controlo ao prompt, sem
 * bloquear a sessão nem consumir registos do histórico.
 */

import { MAX_HISTORY_DISPLAY } from './history.js';
import { formatEntryLookup, formatHistory } from './formatter.js';

export const HISTORY_COMMANDS = new Set([':history', ':historico', ':hist']);
export const EXIT_COMMANDS = new Set([':quit', ':exit', ':sair']);
export const HELP_COMMANDS = new Set([':help', ':ajuda']);

/**
 * @typedef {object} CommandOutcome
 * @property {boolean} ok
 * @property {string[]} lines linhas a imprimir
 * @property {boolean} [exit] termina a sessão
 */

/**
 * Cria o interpretador de linhas para uma sessão.
 * @param {import('./session.js').CalculatorSession} session
 * @param {{ limit?: number }} [options]
 * @returns {(line: string) => CommandOutcome}
 */
export function createCommandRouter(session, options = {}) {
  const limit = options.limit ?? MAX_HISTORY_DISPLAY;

  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError('O limite de apresentação do histórico deve ser um inteiro positivo.');
  }

  /** @param {string[]} args @returns {CommandOutcome} */
  function handleHistory(args) {
    if (args.length === 0) {
      return { ok: true, lines: formatHistory(session.historyView(limit)) };
    }

    if (args.length > 1) {
      return { ok: false, lines: ['Uso: :history ou :history <posição>.'] };
    }

    const raw = args[0];
    const position = Number(raw);

    if (!Number.isInteger(position) || position < 1) {
      return {
        ok: false,
        lines: formatEntryLookup({ ok: false, reason: 'invalid-position', raw, total: session.historySize }),
      };
    }

    const lookup = session.entryAt(position);
    return { ok: lookup.ok, lines: formatEntryLookup({ ...lookup, position, raw }) };
  }

  return function run(line) {
    const trimmed = typeof line === 'string' ? line.trim() : '';

    if (trimmed === '') {
      return { ok: true, lines: [] };
    }

    const [head, ...args] = trimmed.split(/\s+/);
    const command = head.toLowerCase();

    if (EXIT_COMMANDS.has(command)) {
      return { ok: true, lines: ['Sessão terminada.'], exit: true };
    }

    if (HELP_COMMANDS.has(command)) {
      return {
        ok: true,
        lines: [
          'Comandos disponíveis:',
          '  <expressão>         calcula a expressão (ex.: 2 + 2)',
          `  :history            lista os últimos ${limit} cálculos da sessão, por ordem cronológica`,
          '  :history <posição>  apresenta o cálculo na posição indicada',
          '  :quit               termina a sessão',
        ],
      };
    }

    if (HISTORY_COMMANDS.has(command)) {
      return handleHistory(args);
    }

    if (command.startsWith(':')) {
      return { ok: false, lines: [`Comando desconhecido: ${head}. Usa :help para ver os comandos disponíveis.`] };
    }

    const outcome = session.evaluate(trimmed);
    return outcome.ok ? { ok: true, lines: [outcome.display] } : { ok: false, lines: [outcome.message] };
  };
}

/**
 * Atalho para uma única linha.
 * @param {import('./session.js').CalculatorSession} session
 * @param {string} line
 * @param {{ limit?: number }} [options]
 * @returns {CommandOutcome}
 */
export function executeLine(session, line, options = {}) {
  return createCommandRouter(session, options)(line);
}
