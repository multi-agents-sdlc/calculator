import { HISTORY_LIMIT, type HistoryEntry } from '../domain/history';

/**
 * Porta mínima de persistência. `window.localStorage` cumpre-a, mas os testes
 * usam uma implementação em memória, o que mantém o adapter substituível.
 */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const HISTORY_STORAGE_KEY = 'calculator.history.v1';

const SCHEMA_VERSION = 1;

export type HistoryStorageErrorCode = 'CORRUPT_DATA' | 'UNAVAILABLE';

export class HistoryStorageError extends Error {
  readonly code: HistoryStorageErrorCode;

  constructor(code: HistoryStorageErrorCode, message: string) {
    super(message);
    this.name = 'HistoryStorageError';
    this.code = code;
  }
}

interface PersistedHistory {
  readonly version: number;
  readonly entries: readonly HistoryEntry[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function toHistoryEntry(value: unknown): HistoryEntry | null {
  if (!isRecord(value)) {
    return null;
  }

  const { id, expression, result, createdAt } = value;

  if (typeof id !== 'string' || id.trim().length === 0) {
    return null;
  }

  if (typeof expression !== 'string' || expression.trim().length === 0) {
    return null;
  }

  if (typeof result !== 'number' || !Number.isFinite(result)) {
    return null;
  }

  if (typeof createdAt !== 'string' || Number.isNaN(Date.parse(createdAt))) {
    return null;
  }

  return { id, expression, result, createdAt };
}

export class LocalHistoryRepository {
  private readonly storage: KeyValueStorage;

  constructor(storage: KeyValueStorage) {
    this.storage = storage;
  }

  /**
   * Lê o histórico guardado. Devolve `[]` quando ainda não existe nada e lança
   * `HistoryStorageError` quando os dados estão ilegíveis, para que a interface
   * possa oferecer recuperação em vez de falhar em silêncio.
   */
  load(): HistoryEntry[] {
    let raw: string | null;

    try {
      raw = this.storage.getItem(HISTORY_STORAGE_KEY);
    } catch {
      throw new HistoryStorageError(
        'UNAVAILABLE',
        'Não foi possível aceder ao histórico guardado neste dispositivo.',
      );
    }

    if (raw === null || raw.trim().length === 0) {
      return [];
    }

    let parsed: unknown;

    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new HistoryStorageError(
        'CORRUPT_DATA',
        'O histórico guardado está ilegível. Podes apagá-lo para continuar a calcular.',
      );
    }

    if (!isRecord(parsed) || !Array.isArray(parsed.entries)) {
      throw new HistoryStorageError(
        'CORRUPT_DATA',
        'O histórico guardado tem um formato desconhecido. Podes apagá-lo para continuar a calcular.',
      );
    }

    if (parsed.version !== SCHEMA_VERSION) {
      throw new HistoryStorageError(
        'CORRUPT_DATA',
        'O histórico guardado foi criado por uma versão incompatível. Podes apagá-lo para continuar a calcular.',
      );
    }

    const entries: HistoryEntry[] = [];

    for (const rawEntry of parsed.entries) {
      const entry = toHistoryEntry(rawEntry);

      if (entry !== null) {
        entries.push(entry);
      }
    }

    return entries.slice(0, HISTORY_LIMIT);
  }

  save(entries: readonly HistoryEntry[]): void {
    const payload: PersistedHistory = {
      version: SCHEMA_VERSION,
      entries: entries.slice(0, HISTORY_LIMIT),
    };

    try {
      this.storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      throw new HistoryStorageError(
        'UNAVAILABLE',
        'Não foi possível guardar o histórico neste dispositivo.',
      );
    }
  }

  clear(): void {
    try {
      this.storage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      throw new HistoryStorageError(
        'UNAVAILABLE',
        'Não foi possível apagar o histórico guardado neste dispositivo.',
      );
    }
  }
}
