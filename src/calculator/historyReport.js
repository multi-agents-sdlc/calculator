/**
 * Apresentação do histórico da sessão.
 *
 * Camada de formatação: recebe o histórico, devolve linhas prontas a imprimir,
 * sem alterar o estado da sessão.
 */

import { formatResult } from './format.js';

export const DEFAULT_HISTORY_LIMIT = 10;

export const EMPTY_HISTORY_MESSAGE =
  'Histórico vazio: ainda não foram registados cálculos nesta sessão.';

export const INVALID_HISTORY_COMMAND_MESSAGE =
  'Utilização: history [posição] — sem posição lista o histórico da sessão.';

/**
 * Linha de um registo, com posição, expressão e resultado no formato normal.
 * @param {{position: number, expression: string, result: number}} record
 * @returns {string}
 */
export function formatHistoryEntry(record) {
  return `${record.position}: ${record.expression} = ${formatResult(record.result)}`;
}

/**
 * Linhas da listagem do histórico, por ordem cronológica.
 *
 * Quando o número de registos excede o limite de apresentação, são listados os
 * mais recentes até ao limite e é indicado o total de registos da sessão.
 *
 * @param {import('./history.js').SessionHistory} history
 * @param {{limit?: number}} [options]
 * @returns {string[]}
 */
export function buildHistoryLines(history, { limit = DEFAULT_HISTORY_LIMIT } = {}) {
  const total = history.size;

  if (total === 0) {
    return [EMPTY_HISTORY_MESSAGE];
  }

  const bounded = Math.max(1, Math.trunc(limit));
  const records = history.recent(bounded);
  const lines = records.map(formatHistoryEntry);

  if (total > records.length) {
    lines.push(
      `A mostrar os ${records.length} registos mais recentes de ${total} registos da sessão.`,
    );
  }

  return lines;
}

/**
 * Linhas da consulta de um registo pela sua posição.
 *
 * @param {import('./history.js').SessionHistory} history
 * @param {number} position posição pedida pelo utilizador
 * @returns {{ok: boolean, lines: string[]}}
 */
export function buildHistoryEntryLookup(history, position) {
  const record = history.find(position);

  if (record) {
    return { ok: true, lines: [formatHistoryEntry(record)] };
  }

  if (history.size === 0) {
    return {
      ok: false,
      lines: [`Posição ${position} não existe no histórico: o histórico está vazio.`],
    };
  }

  return {
    ok: false,
    lines: [
      `Posição ${position} não existe no histórico. A sessão tem ${history.size} registos (posições 1 a ${history.size}).`,
    ],
  };
}
