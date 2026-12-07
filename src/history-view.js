/**
 * Apresentação do histórico de cálculos.
 *
 * O rendering recebe o `document` por parâmetro (em vez de o ler do global)
 * para poder ser testado sem browser real.
 */

export const DEFAULT_LOCALE = 'pt-PT';
export const DEFAULT_EMPTY_MESSAGE = 'Ainda não há cálculos no histórico.';

const dateFormatterCache = new Map();
const numberFormatterCache = new Map();

function dateFormatter(locale) {
  if (!dateFormatterCache.has(locale)) {
    dateFormatterCache.set(
      locale,
      new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'medium' }),
    );
  }
  return dateFormatterCache.get(locale);
}

function numberFormatter(locale) {
  if (!numberFormatterCache.has(locale)) {
    numberFormatterCache.set(
      locale,
      new Intl.NumberFormat(locale, { maximumFractionDigits: 12 }),
    );
  }
  return numberFormatterCache.get(locale);
}

/**
 * @param {number} value
 * @param {string} [locale]
 * @returns {string}
 */
export function formatNumber(value, locale = DEFAULT_LOCALE) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return '—';
  }
  return numberFormatter(locale).format(value);
}

/**
 * @param {string} isoDate
 * @param {string} [locale]
 * @returns {string} string vazia quando a data é inválida
 */
export function formatTimestamp(isoDate, locale = DEFAULT_LOCALE) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return dateFormatter(locale).format(date);
}

/**
 * Converte entradas de domínio em view models prontos a renderizar.
 *
 * @param {ReadonlyArray<{id: string, expression: string, result: number, createdAt: string}>} entries
 * @param {{locale?: string}} [options]
 */
export function toHistoryViewModels(entries, { locale = DEFAULT_LOCALE } = {}) {
  return entries.map((entry) => ({
    id: entry.id,
    expression: entry.expression,
    result: formatNumber(entry.result, locale),
    resultValue: entry.result,
    createdAt: entry.createdAt,
    timestamp: formatTimestamp(entry.createdAt, locale),
  }));
}

function createNode(doc, tag, className, text) {
  const node = doc.createElement(tag);
  if (className) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

/**
 * Renderiza o histórico dentro de `container`, substituindo o conteúdo anterior.
 *
 * @param {Document} doc
 * @param {HTMLElement} container
 * @param {ReadonlyArray<object>} entries entradas mais recentes primeiro
 * @param {{locale?: string, emptyMessage?: string}} [options]
 * @returns {Array<object>} view models renderizados
 */
export function renderHistory(doc, container, entries, options = {}) {
  const { locale = DEFAULT_LOCALE, emptyMessage = DEFAULT_EMPTY_MESSAGE } = options;
  const models = toHistoryViewModels(entries, { locale });

  container.replaceChildren();

  if (models.length === 0) {
    container.dataset.state = 'empty';
    container.append(createNode(doc, 'p', 'history-empty', emptyMessage));
    return models;
  }

  container.dataset.state = 'filled';
  const list = createNode(doc, 'ol', 'history-list');
  list.setAttribute('aria-label', 'Histórico de cálculos');

  for (const model of models) {
    const item = createNode(doc, 'li', 'history-item');
    item.setAttribute('data-history-id', model.id);

    item.append(
      createNode(doc, 'span', 'history-item__expression', `${model.expression} =`),
      createNode(doc, 'output', 'history-item__result', model.result),
    );

    if (model.timestamp) {
      const time = createNode(doc, 'time', 'history-item__time', model.timestamp);
      time.setAttribute('datetime', model.createdAt);
      item.append(time);
    }

    list.append(item);
  }

  container.append(list);
  return models;
}
