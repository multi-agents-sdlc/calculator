/**
 * Regras de domínio do histórico de cálculos.
 *
 * Todas as operações são puras: recebem a lista actual e devolvem uma nova lista,
 * o que mantém a persistência (adapter) e a interface (React) substituíveis.
 */

export interface HistoryEntry {
  readonly id: string;
  readonly expression: string;
  readonly result: number;
  readonly createdAt: string;
}

/** Tecto de memória/localStorage para o histórico. */
export const HISTORY_LIMIT = 200;

/** Cálculos com mais dias do que isto são considerados "antigos". */
export const DEFAULT_RETENTION_DAYS = 7;

export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface CreateHistoryEntryInput {
  readonly expression: string;
  readonly result: number;
  readonly now?: Date;
  readonly id?: string;
}

function generateId(): string {
  const cryptoApi = globalThis.crypto;

  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createHistoryEntry({
  expression,
  result,
  now = new Date(),
  id,
}: CreateHistoryEntryInput): HistoryEntry {
  const normalizedExpression = expression.trim();

  if (normalizedExpression.length === 0) {
    throw new Error('Não é possível guardar um cálculo sem expressão.');
  }

  if (!Number.isFinite(result)) {
    throw new Error('Não é possível guardar um cálculo com resultado não numérico.');
  }

  if (Number.isNaN(now.getTime())) {
    throw new Error('Não é possível guardar um cálculo com data inválida.');
  }

  return {
    id: id ?? generateId(),
    expression: normalizedExpression,
    result,
    createdAt: now.toISOString(),
  };
}

/** Insere o cálculo mais recente no topo, respeitando o limite do histórico. */
export function prependEntry(
  entries: readonly HistoryEntry[],
  entry: HistoryEntry,
  limit: number = HISTORY_LIMIT,
): HistoryEntry[] {
  return [entry, ...entries].slice(0, Math.max(limit, 0));
}

export function removeEntry(entries: readonly HistoryEntry[], id: string): HistoryEntry[] {
  return entries.filter((entry) => entry.id !== id);
}

export function clearHistory(): HistoryEntry[] {
  return [];
}

export interface DeleteOldEntriesOptions {
  readonly now?: Date;
  readonly retentionDays?: number;
}

export interface DeleteOldEntriesResult {
  readonly kept: HistoryEntry[];
  readonly removed: HistoryEntry[];
}

/**
 * Separa os cálculos antigos (mais velhos do que `retentionDays`) dos que ficam.
 * Entradas com data inválida são tratadas como antigas, para que o histórico
 * corrompido também possa ser limpo por esta via.
 */
export function deleteOldEntries(
  entries: readonly HistoryEntry[],
  { now = new Date(), retentionDays = DEFAULT_RETENTION_DAYS }: DeleteOldEntriesOptions = {},
): DeleteOldEntriesResult {
  if (!Number.isFinite(retentionDays) || retentionDays < 0) {
    throw new RangeError('Os dias de retenção têm de ser um número maior ou igual a zero.');
  }

  if (Number.isNaN(now.getTime())) {
    throw new RangeError('A data de referência para apagar cálculos antigos é inválida.');
  }

  const cutoff = now.getTime() - retentionDays * MS_PER_DAY;
  const kept: HistoryEntry[] = [];
  const removed: HistoryEntry[] = [];

  for (const entry of entries) {
    const timestamp = Date.parse(entry.createdAt);

    if (Number.isNaN(timestamp) || timestamp < cutoff) {
      removed.push(entry);
    } else {
      kept.push(entry);
    }
  }

  return { kept, removed };
}
