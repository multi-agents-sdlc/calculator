import { ConfirmAction } from './ConfirmAction';
import { formatCalculatedAt, formatNumber } from '../domain/format';
import type { HistoryEntry } from '../domain/history';

export interface HistoryPanelProps {
  readonly entries: readonly HistoryEntry[];
  readonly error: string | null;
  readonly statusMessage: string;
  readonly retentionDays: number;
  readonly onDeleteEntry: (id: string) => void;
  readonly onDeleteOld: () => void;
  readonly onDeleteAll: () => void;
  readonly onDismissError: () => void;
}

export function HistoryPanel({
  entries,
  error,
  statusMessage,
  retentionDays,
  onDeleteEntry,
  onDeleteOld,
  onDeleteAll,
  onDismissError,
}: HistoryPanelProps) {
  const isEmpty = entries.length === 0;
  const retentionLabel = retentionDays === 1 ? '1 dia' : `${retentionDays} dias`;

  return (
    <section className="card" aria-labelledby="history-heading">
      <h2 id="history-heading">Histórico</h2>

      {error !== null && (
        <div className="alert" role="alert">
          <p className="alert__message">{error}</p>
          <button type="button" className="button button--ghost" onClick={onDismissError}>
            Fechar aviso
          </button>
        </div>
      )}

      <p className="status" role="status" aria-live="polite">
        {statusMessage}
      </p>

      {isEmpty ? (
        <p className="history__empty">
          Ainda não há cálculos no histórico. Cada cálculo que fizeres fica guardado aqui.
        </p>
      ) : (
        <>
          <ol className="history" aria-label="Cálculos guardados">
            {entries.map((entry) => (
              <li key={entry.id} className="history__item">
                <p className="history__expression">
                  <span className="history__expression-text">{entry.expression}</span>
                  {' = '}
                  <strong className="history__result">{formatNumber(entry.result)}</strong>
                </p>
                <p className="history__meta">
                  <time dateTime={entry.createdAt}>{formatCalculatedAt(entry.createdAt)}</time>
                </p>
                <button
                  type="button"
                  className="button button--ghost"
                  onClick={() => onDeleteEntry(entry.id)}
                  aria-label={`Remover cálculo ${entry.expression} = ${formatNumber(entry.result)}`}
                >
                  Remover
                </button>
              </li>
            ))}
          </ol>

          <div className="history__actions">
            <ConfirmAction
              label="Apagar antigos"
              question={`Apagar os cálculos com mais de ${retentionLabel}?`}
              confirmLabel="Confirmar e apagar antigos"
              onConfirm={onDeleteOld}
            />
            <ConfirmAction
              label="Apagar tudo"
              question="Apagar todos os cálculos do histórico?"
              confirmLabel="Confirmar e apagar tudo"
              onConfirm={onDeleteAll}
            />
          </div>

          <p className="history__hint">
            São considerados antigos os cálculos com mais de {retentionLabel}.
          </p>
        </>
      )}
    </section>
  );
}
