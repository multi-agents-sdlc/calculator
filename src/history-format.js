export const EMPTY_HISTORY_MESSAGE = 'Sem cálculos registados nesta sessão.';

/** Limite de apresentação usado quando `history` é executado sem argumentos. */
export const DEFAULT_DISPLAY_LIMIT = 20;

/**
 * Largura máxima (configurável internamente) da coluna da expressão.
 * Expressões mais longas são truncadas na apresentação; o histórico em
 * memória mantém sempre o texto completo.
 */
export const DEFAULT_MAX_EXPRESSION_WIDTH = 40;

const COLUMN_SEPARATOR = '  ';
const ELLIPSIS = '…';
const INDEX_HEADER = '#';
const EXPRESSION_HEADER = 'Expressão';
const RESULT_HEADER = 'Resultado';

function toPositiveInteger(value, fallback) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric < 1) return fallback;
  return Math.trunc(numeric);
}

function toText(value) {
  if (typeof value === 'string') return value;
  return String(value ?? '');
}

/**
 * Trunca uma expressão para a largura máxima permitida, terminando com `…`.
 */
export function truncateExpression(text, maxWidth = DEFAULT_MAX_EXPRESSION_WIDTH) {
  const width = toPositiveInteger(maxWidth, DEFAULT_MAX_EXPRESSION_WIDTH);
  const value = toText(text);

  if (value.length <= width) return value;
  if (width === 1) return ELLIPSIS;

  return `${value.slice(0, width - 1)}${ELLIPSIS}`;
}

/**
 * Indicação de entradas omitidas pela apresentação, ou `null` quando todas as
 * entradas são apresentadas.
 */
export function describeOmittedEntries(shown, total) {
  const omitted = total - shown;
  if (omitted <= 0) return null;

  const omittedLabel =
    omitted === 1 ? '1 entrada anterior não apresentada' : `${omitted} entradas anteriores não apresentadas`;

  return `A mostrar ${shown} de ${total} entradas; ${omittedLabel}.`;
}

function buildLine(cells, widths) {
  const line = [
    toText(cells.index).padStart(widths.index),
    toText(cells.expression).padEnd(widths.expression),
    toText(cells.result).padStart(widths.result),
  ].join(COLUMN_SEPARATOR);

  return line.replace(/\s+$/, '');
}

/**
 * Formata o histórico em colunas alinhadas (índice, expressão, resultado).
 *
 * - A largura de cada coluna é calculada a partir do conteúdo apresentado.
 * - A coluna da expressão é limitada por `maxExpressionWidth`; expressões
 *   maiores são truncadas com `…`.
 * - Não são emitidos códigos ANSI, pelo que a listagem é legível quando
 *   redireccionada para um ficheiro.
 */
export function formatHistory(entries, options = {}) {
  const all = Array.isArray(entries) ? entries : [];
  if (all.length === 0) return EMPTY_HISTORY_MESSAGE;

  const displayLimit = toPositiveInteger(options.displayLimit, DEFAULT_DISPLAY_LIMIT);
  const maxExpressionWidth = toPositiveInteger(options.maxExpressionWidth, DEFAULT_MAX_EXPRESSION_WIDTH);

  const visible = all.slice(Math.max(0, all.length - displayLimit));

  const rows = visible.map((entry) => {
    const index = entry && entry.index !== undefined ? entry.index : all.indexOf(entry) + 1;
    return {
      index: toText(index),
      expression: truncateExpression(entry && entry.expression, maxExpressionWidth),
      result: toText(entry && entry.result),
    };
  });

  const widths = {
    index: Math.max(INDEX_HEADER.length, ...rows.map((row) => row.index.length)),
    expression: Math.min(
      maxExpressionWidth,
      Math.max(EXPRESSION_HEADER.length, ...rows.map((row) => row.expression.length)),
    ),
    result: Math.max(RESULT_HEADER.length, ...rows.map((row) => row.result.length)),
  };

  const header = [INDEX_HEADER, EXPRESSION_HEADER, RESULT_HEADER];
  const separator = [widths.index, widths.expression, widths.result].map((width) => '-'.repeat(width));

  const lines = [];
  const omittedNotice = describeOmittedEntries(rows.length, all.length);
  if (omittedNotice) lines.push(omittedNotice);

  lines.push(
    buildLine({ index: header[0], expression: header[1], result: header[2] }, widths),
    separator.join(COLUMN_SEPARATOR),
  );

  for (const row of rows) lines.push(buildLine(row, widths));

  return lines.join('\n');
}
