/**
 * Transformações puras entre o estado do histórico e o que a UI apresenta.
 * Sem DOM, para poder ser verificado com testes unitários.
 */

export const DEFAULT_LOCALE = 'pt-PT';

function isValidDate(date) {
  return date instanceof Date && !Number.isNaN(date.getTime());
}

function isSameCalendarDay(left, right) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

/**
 * Rótulo humano para o instante do cálculo: "Hoje, 14:32" / "Ontem, 09:05" / "03/02/2025, 18:20".
 * @param {string | Date} value
 * @param {{ locale?: string, now?: Date }} [options]
 */
export function formatTimestamp(value, options = {}) {
  const { locale = DEFAULT_LOCALE, now = new Date() } = options;
  const date = value instanceof Date ? value : new Date(value);

  if (!isValidDate(date)) {
    return 'Data desconhecida';
  }

  const time = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date);

  if (isValidDate(now) && isSameCalendarDay(date, now)) {
    return `Hoje, ${time}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (isValidDate(now) && isSameCalendarDay(date, yesterday)) {
    return `Ontem, ${time}`;
  }

  const day = new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);

  return `${day}, ${time}`;
}

/**
 * View model consumido pela lista de histórico.
 * @param {Array<{id: string, expression: string, result: string, createdAt: string}>} entries
 * @param {{ locale?: string, now?: Date }} [options]
 */
export function toHistoryView(entries, options = {}) {
  if (!Array.isArray(entries)) {
    return [];
  }

  return entries.map((entry) => {
    const timeLabel = formatTimestamp(entry.createdAt, options);
    const expression = String(entry.expression ?? '');
    const result = String(entry.result ?? '');
    return {
      id: String(entry.id ?? ''),
      expression,
      result,
      createdAt: String(entry.createdAt ?? ''),
      timeLabel,
      timeDateTime: typeof entry.createdAt === 'string' ? entry.createdAt : '',
      accessibleLabel: `${expression} é igual a ${result} (${timeLabel})`,
    };
  });
}

/**
 * Texto de resumo da secção de histórico.
 * @param {number} count
 * @param {{ limit?: number }} [options]
 */
export function buildSummary(count, options = {}) {
  const { limit } = options;
  const total = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;

  if (total === 0) {
    return 'Ainda não há cálculos guardados.';
  }

  const label = total === 1 ? '1 cálculo guardado' : `${total} cálculos guardados`;

  if (limit && total >= limit) {
    return `${label}. A mostrar os ${limit} mais recentes.`;
  }

  return `${label}.`;
}
