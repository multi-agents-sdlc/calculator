export const DEFAULT_HISTORY_LIMIT = 20;
export const EMPTY_HISTORY_MESSAGE = 'Sem cálculos registados nesta sessão.';
export const HISTORY_USAGE_MESSAGE = 'Utilização: history [N], em que N é um inteiro positivo.';

const POSITIVE_INTEGER = /^[1-9][0-9]*$/;

/**
 * Valida o argumento opcional do comando `history`.
 *
 * @param {string} rawArgument
 * @returns {number | null} limite válido, ou `null` se o argumento for inválido.
 */
export function parseHistoryLimit(rawArgument) {
  if (typeof rawArgument !== 'string' || !POSITIVE_INTEGER.test(rawArgument)) {
    return null;
  }
  const limit = Number(rawArgument);
  return Number.isSafeInteger(limit) ? limit : null;
}

/**
 * Executa o comando `history`, devolvendo apenas o que deve ser impresso.
 *
 * O comando é de leitura: nunca altera o histórico.
 *
 * @param {{ list(): Array<{position: number, expression: string, result: string}> }} repository
 * @param {string[]} [args]
 * @returns {{ output: string[], exitCode: number }}
 */
export function runHistoryCommand(repository, args = []) {
  if (args.length > 1) {
    return usageError();
  }

  let limit = DEFAULT_HISTORY_LIMIT;
  if (args.length === 1) {
    const parsedLimit = parseHistoryLimit(args[0]);
    if (parsedLimit === null) {
      return usageError();
    }
    limit = parsedLimit;
  }

  const entries = repository.list();
  if (entries.length === 0) {
    return { output: [EMPTY_HISTORY_MESSAGE], exitCode: 0 };
  }

  const visibleEntries = entries.slice(Math.max(0, entries.length - limit));
  const omittedCount = entries.length - visibleEntries.length;

  const output = [];
  if (omittedCount > 0) {
    output.push(
      `... ${omittedCount} entradas anteriores não apresentadas (usa "history ${entries.length}" para ver todas).`
    );
  }
  for (const entry of visibleEntries) {
    output.push(formatEntry(entry));
  }

  return { output, exitCode: 0 };
}

/**
 * Formata uma entrada preservando a numeração original e o resultado guardado.
 *
 * @param {{position: number, expression: string, result: string}} entry
 * @returns {string}
 */
export function formatEntry(entry) {
  return `${entry.position}: ${entry.expression} = ${entry.result}`;
}

function usageError() {
  return { output: [HISTORY_USAGE_MESSAGE], exitCode: 2 };
}
