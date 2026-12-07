import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  DEFAULT_RETENTION_DAYS,
  createHistoryEntry,
  deleteOldEntries,
  prependEntry,
  removeEntry,
  type HistoryEntry,
} from '../domain/history';
import {
  HistoryStorageError,
  LocalHistoryRepository,
  type KeyValueStorage,
} from '../storage/historyRepository';

export interface UseCalculationHistoryOptions {
  readonly retentionDays?: number;
  readonly now?: () => Date;
}

export interface CalculationHistoryState {
  readonly entries: HistoryEntry[];
  readonly error: string | null;
  readonly statusMessage: string;
  readonly retentionDays: number;
  readonly addCalculation: (expression: string, result: number) => void;
  readonly deleteEntry: (id: string) => void;
  readonly deleteOldCalculations: () => void;
  readonly deleteAllCalculations: () => void;
  readonly dismissError: () => void;
}

function createMemoryStorage(): KeyValueStorage {
  const items = new Map<string, string>();

  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
    removeItem: (key) => {
      items.delete(key);
    },
  };
}

const memoryStorage = createMemoryStorage();

/**
 * `localStorage` pode estar indisponível (modo privado, cookies bloqueados).
 * Nesse caso a aplicação continua a funcionar com armazenamento em memória;
 * a limitação só é comunicada se uma escrita falhar.
 */
export function createDefaultRepository(): LocalHistoryRepository {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const probeKey = '__calculator_storage_probe__';
      window.localStorage.setItem(probeKey, '1');
      window.localStorage.removeItem(probeKey);
      return new LocalHistoryRepository(window.localStorage);
    }
  } catch {
    // Sem acesso ao armazenamento persistente: cai para memória.
  }

  return new LocalHistoryRepository(memoryStorage);
}

function describeFailure(cause: unknown): string {
  if (cause instanceof HistoryStorageError) {
    return cause.message;
  }

  return 'Ocorreu um erro inesperado ao gerir o histórico.';
}

function pluralizeRemoved(removed: number): string {
  return removed === 1
    ? '1 cálculo antigo apagado do histórico.'
    : `${removed} cálculos antigos apagados do histórico.`;
}

export function useCalculationHistory(
  repository?: LocalHistoryRepository,
  {
    retentionDays = DEFAULT_RETENTION_DAYS,
    now = () => new Date(),
  }: UseCalculationHistoryOptions = {},
): CalculationHistoryState {
  const store = useMemo(() => repository ?? createDefaultRepository(), [repository]);
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const entriesRef = useRef<HistoryEntry[]>([]);

  useEffect(() => {
    entriesRef.current = [];

    try {
      const loaded = store.load();
      entriesRef.current = loaded;
      setEntries(loaded);
      setError(null);
    } catch (cause) {
      entriesRef.current = [];
      setEntries([]);
      setError(describeFailure(cause));
    }
  }, [store]);

  /**
   * Aplica a alteração em memória e tenta persistir. Um erro de persistência
   * nunca reverte o que o utilizador vê, mas é mostrado junto da lista.
   */
  const commit = useCallback(
    (next: HistoryEntry[], message?: string): void => {
      entriesRef.current = next;
      setEntries(next);

      if (message !== undefined) {
        setStatusMessage(message);
      }

      try {
        store.save(next);
        setError(null);
      } catch (cause) {
        setError(describeFailure(cause));
      }
    },
    [store],
  );

  const addCalculation = useCallback(
    (expression: string, result: number): void => {
      try {
        const entry = createHistoryEntry({ expression, result, now: now() });
        commit(prependEntry(entriesRef.current, entry), '');
      } catch {
        setError('Não foi possível guardar este cálculo no histórico.');
      }
    },
    [commit, now],
  );

  const deleteEntry = useCallback(
    (id: string): void => {
      const current = entriesRef.current;
      const next = removeEntry(current, id);

      if (next.length === current.length) {
        return;
      }

      commit(next, 'Cálculo removido do histórico.');
    },
    [commit],
  );

  const deleteOldCalculations = useCallback((): void => {
    const { kept, removed } = deleteOldEntries(entriesRef.current, {
      now: now(),
      retentionDays,
    });

    commit(
      kept,
      removed.length === 0
        ? 'Não havia cálculos antigos para apagar.'
        : pluralizeRemoved(removed.length),
    );
  }, [commit, now, retentionDays]);

  const deleteAllCalculations = useCallback((): void => {
    const hadEntries = entriesRef.current.length > 0;
    commit([], hadEntries ? 'Histórico apagado por completo.' : 'O histórico já estava vazio.');
  }, [commit]);

  const dismissError = useCallback((): void => {
    setError(null);
  }, []);

  return {
    entries,
    error,
    statusMessage,
    retentionDays,
    addCalculation,
    deleteEntry,
    deleteOldCalculations,
    deleteAllCalculations,
    dismissError,
  };
}
