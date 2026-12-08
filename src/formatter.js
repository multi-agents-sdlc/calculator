/**
 * Apresentação em texto simples dos resultados da consulta de histórico.
 *
 * Regras de produto: mensagens de estado em texto simples, sem stack traces, e
 * sem alterar o formato de saída do cálculo.
 */

import { MAX_HISTORY_DISPLAY } from './history.js';

export const EMPTY_HISTORY_MESSAGE = 'Não existem cálculos registados nesta sessão.';

/**
 * Linha de um registo: posição, expressão e resultado.
 * @param {{ position: number, expression: string, result: string }} entry
 * @returns {string}
 */
export function formatEntryLine(entry) {
  return `${entry.position}. ${entry.expression} = ${entry.result}`;
}

/**
 * Linhas a imprimir para a consulta de histórico completo.
 * @param {{ entries: Array<{ position: number, expression: string, result: string }>, total: number, omitted: number, limit: number }} view
 * @returns {string[]}
 */
export function formatHistory(view) {
  if (view.total === 0) {
    return [EMPTY_HISTORY_MESSAGE];
  }

  const lines = view.entries.map(formatEntryLine);

  if (view.omitted > 0) {
    lines.push(
      `A mostrar os ${view.entries.length} cálculos mais recentes de ${view.total} registados nesta sessão (limite: ${view.limit ?? MAX_HISTORY_DISPLAY}).`,
    );
  }

  return lines;
}

/**
 * Linhas a imprimir para a consulta de uma posição específica.
 * @param {{ ok: boolean, entry?: { position: number, expression: string, result: string }, reason?: string, total?: number, position?: number, raw?: string }} lookup
 * @returns {string[]}
 */
export function formatEntryLookup(lookup) {
  if (lookup.ok && lookup.entry) {
    return [formatEntryLine(lookup.entry)];
  }

  const total = lookup.total ?? 0;

  if (lookup.reason === 'invalid-position') {
    return [
      `Posição inválida: "${lookup.raw ?? ''}". Indica um número inteiro positivo, por exemplo: :history 2.`,
    ];
  }

  if (total === 0) {
    return [`A posição ${lookup.position} não existe no histórico. ${EMPTY_HISTORY_MESSAGE}`];
  }

  return [
    `A posição ${lookup.position} não existe no histórico. Esta sessão tem ${total} ${total === 1 ? 'registo' : 'registos'}.`,
  ];
}
