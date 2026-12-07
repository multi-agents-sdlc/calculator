/**
 * Apresentação do histórico da sessão.
 *
 * Funções puras: recebem registos e devolvem linhas de texto. Não acedem ao
 * histórico nem alteram estado, pelo que consultar o histórico é sempre uma
 * operação sem efeitos colaterais.
 */

import { formatResult } from '../domain/format.js';
import type { CalculationRecord } from '../domain/history.js';

/** Limite de registos apresentados numa listagem de histórico. */
export const DEFAULT_HISTORY_LIMIT = 10;

export const EMPTY_HISTORY_MESSAGE = 'Histórico da sessão vazio: ainda não foram efetuados cálculos.';

/** Linha de um registo: `#2  1 / 4 = 0.25`. */
export function formatHistoryRecord(record: CalculationRecord): string {
  return `#${record.position}  ${record.expression} = ${formatResult(record.result)}`;
}

/**
 * Lista os registos por ordem cronológica, limitada aos `limit` mais recentes.
 *
 * Quando o histórico excede o limite, é também indicado o total de registos
 * existentes na sessão.
 */
export function formatHistoryView(
  records: readonly CalculationRecord[],
  limit: number = DEFAULT_HISTORY_LIMIT,
): readonly string[] {
  if (records.length === 0) {
    return [EMPTY_HISTORY_MESSAGE];
  }

  const effectiveLimit = Number.isInteger(limit) && limit > 0 ? limit : DEFAULT_HISTORY_LIMIT;
  const hidden = Math.max(0, records.length - effectiveLimit);
  const visible = hidden === 0 ? records : records.slice(hidden);

  const header =
    hidden === 0
      ? `Histórico da sessão (${records.length} registo(s)):`
      : `Histórico da sessão (${records.length} registo(s), a mostrar os ${visible.length} mais recentes):`;

  return [header, ...visible.map(formatHistoryRecord)];
}

/** Detalhe de um registo consultado por posição. */
export function formatHistoryRecordDetail(record: CalculationRecord): string {
  return formatHistoryRecord(record);
}

/** Mensagem de erro para uma posição inexistente no histórico. */
export function formatHistoryRecordNotFound(position: number, totalRecords: number): string {
  if (totalRecords === 0) {
    return `Não existe registo na posição ${position}: o histórico da sessão está vazio.`;
  }

  return `Não existe registo na posição ${position}: o histórico da sessão tem ${totalRecords} registo(s) (posições válidas: 1 a ${totalRecords}).`;
}

/** Mensagem de erro para um argumento de posição que não é um inteiro positivo. */
export function formatInvalidHistoryPosition(argument: string): string {
  return `Posição inválida "${argument}": usa "history" ou "history <posição>", com uma posição inteira positiva.`;
}
