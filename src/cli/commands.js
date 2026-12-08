import {
  CalculationError,
  evaluateExpression,
  formatNumber,
} from '../calculator/evaluate.js';
import { DEFAULT_HISTORY_LIMIT } from '../calculator/history.js';

const COMMANDS = new Set(['history', 'help', 'exit', 'quit']);

export const EMPTY_HISTORY_MESSAGE =
  'Histórico vazio: ainda não foi registado nenhum cálculo nesta sessão.';

export const HELP_MESSAGE = [
  'Comandos disponíveis:',
  '  history          mostra os cálculos mais recentes da sessão',
  '  history <posição> mostra a expressão e o resultado de um registo',
  '  help             mostra esta ajuda',
  '  exit             termina a sessão',
  'Qualquer outra linha é interpretada como expressão aritmética.',
].join('\n');

/**
 * @param {{position: number, expression: string, result: string}} entry
 * @returns {string}
 */
export function formatEntry(entry) {
  return `${entry.position}) ${entry.expression} = ${entry.result}`;
}

/**
 * @param {{position: number, expression: string, result: string}} entry
 * @returns {string}
 */
export function formatEntryDetail(entry) {
  return `Posição ${entry.position}: ${entry.expression} = ${entry.result}`;
}

/**
 * @param {import('../calculator/history.js').CalculationHistory} history
 * @param {number} limit
 * @returns {string}
 */
export function formatHistory(history, limit) {
  const { entries, total } = history.list(limit);

  if (total === 0) {
    return `${EMPTY_HISTORY_MESSAGE}\n`;
  }

  const lines = [];

  if (entries.length < total) {
    lines.push(
      `Histórico: a mostrar os ${entries.length} registos mais recentes de ${total}.`,
    );
  } else {
    lines.push(`Histórico: ${total} registo(s).`);
  }

  for (const entry of entries) {
    lines.push(formatEntry(entry));
  }

  return `${lines.join('\n')}\n`;
}

function formatMissingPosition(position, total) {
  const reference =
    total === 0
      ? 'o histórico está vazio'
      : `as posições existentes vão de 1 a ${total}`;

  return `Erro: não existe registo na posição ${position} (${reference}).\n`;
}

function runHistory(args, { session, limit }) {
  if (args.length === 0) {
    return { output: formatHistory(session.history, limit), exit: false };
  }

  if (args.length > 1) {
    return {
      output: 'Erro: usa "history" ou "history <posição>".\n',
      exit: false,
    };
  }

  const raw = args[0];

  if (!/^[0-9]+$/.test(raw)) {
    return {
      output: `Erro: posição inválida "${raw}". Usa "history <posição>".\n`,
      exit: false,
    };
  }

  const position = Number(raw);
  const entry = session.history.get(position);

  if (!entry) {
    return {
      output: formatMissingPosition(position, session.history.size),
      exit: false,
    };
  }

  return { output: `${formatEntryDetail(entry)}\n`, exit: false };
}

function runCommand(name, args, context) {
  switch (name) {
    case 'history':
      return runHistory(args, context);
    case 'help':
      return { output: `${HELP_MESSAGE}\n`, exit: false };
    case 'exit':
    case 'quit':
      return { output: '', exit: true };
    default:
      return { output: `Erro: comando desconhecido "${name}".\n`, exit: false };
  }
}

function runCalculation(line, session) {
  let result;

  try {
    result = formatNumber(evaluateExpression(line));
  } catch (error) {
    if (error instanceof CalculationError) {
      return { output: `Erro: ${error.message}\n`, exit: false };
    }

    return { output: 'Erro: não foi possível calcular a expressão.\n', exit: false };
  }

  // Registo best effort: nunca altera a saída nem provoca erro adicional.
  session.record(line, result);

  return { output: `${result}\n`, exit: false };
}

/**
 * Processa uma linha introduzida no terminal da sessão ativa.
 *
 * @param {string} rawLine
 * @param {{session: ReturnType<typeof import('../calculator/session.js').createSession>, limit?: number}} context
 * @returns {{output: string, exit: boolean}}
 */
export function processLine(rawLine, { session, limit = DEFAULT_HISTORY_LIMIT } = {}) {
  if (!session) {
    throw new TypeError('processLine exige uma sessão ativa.');
  }

  const line = typeof rawLine === 'string' ? rawLine.trim() : '';

  if (line === '') {
    return { output: '', exit: false };
  }

  const withoutColon = line.startsWith(':') ? line.slice(1).trim() : line;

  if (withoutColon === '') {
    return { output: '', exit: false };
  }

  const [head, ...rest] = withoutColon.split(/\s+/);
  const name = head.toLowerCase();

  if (COMMANDS.has(name)) {
    return runCommand(name, rest, { session, limit });
  }

  return runCalculation(line, session);
}
