/**
 * Histórico de cálculos da sessão ativa e validação do argumento N do comando `history`.
 *
 * O histórico vive apenas em memória: cada sessão interativa começa vazia.
 */

export const HISTORY_USAGE_MESSAGE = 'Uso: history [N] — N deve ser um inteiro positivo.';
export const EMPTY_HISTORY_MESSAGE = 'Sem cálculos registados nesta sessão.';
export const DEFAULT_HISTORY_LIMIT = 20;

/** Código de saída usado para erros de utilização do comando `history`. */
export const HISTORY_USAGE_EXIT_CODE = 2;

const POSITIVE_INTEGER_PATTERN = /^[1-9][0-9]*$/;

/**
 * Valida os argumentos recebidos depois da palavra `history`.
 *
 * Aceita zero argumentos (limite por omissão) ou exactamente um inteiro positivo.
 * Texto, decimais, zero, negativos, sinais e argumentos extra são rejeitados com a
 * mesma mensagem de utilização.
 *
 * @param {readonly string[]} args tokens que seguem o comando `history`
 * @returns {{ ok: true, limit: number, explicit: boolean } | { ok: false, error: string }}
 */
export function parseHistoryArguments(args) {
  const tokens = Array.isArray(args) ? args : [];

  if (tokens.length === 0) {
    return { ok: true, limit: DEFAULT_HISTORY_LIMIT, explicit: false };
  }

  if (tokens.length > 1) {
    return { ok: false, error: HISTORY_USAGE_MESSAGE };
  }

  const raw = tokens[0];

  if (typeof raw !== 'string' || !POSITIVE_INTEGER_PATTERN.test(raw)) {
    return { ok: false, error: HISTORY_USAGE_MESSAGE };
  }

  const limit = Number(raw);

  if (!Number.isSafeInteger(limit) || limit < 1) {
    return { ok: false, error: HISTORY_USAGE_MESSAGE };
  }

  return { ok: true, limit, explicit: true };
}

/** Entrada imutável do histórico: posição cronológica, expressão e resultado original. */
export class HistoryEntry {
  constructor(index, expression, result) {
    this.index = index;
    this.expression = expression;
    this.result = result;
    Object.freeze(this);
  }
}

/** Histórico em memória, restrito à sessão ativa. */
export class CalculationHistory {
  #entries = [];

  get size() {
    return this.#entries.length;
  }

  /**
   * Regista um cálculo concluído com sucesso.
   *
   * @param {string} expression expressão tal como foi submetida
   * @param {string} result resultado devolvido no momento do cálculo
   * @returns {HistoryEntry} entrada criada
   */
  add(expression, result) {
    const entry = new HistoryEntry(this.#entries.length + 1, expression, result);
    this.#entries.push(entry);
    return entry;
  }

  /** @returns {HistoryEntry[]} todas as entradas, por ordem cronológica crescente */
  entries() {
    return this.#entries.slice();
  }

  /**
   * Entradas mais recentes, mantendo a numeração original.
   *
   * @param {number} limit número máximo de entradas devolvidas
   * @returns {HistoryEntry[]}
   */
  recent(limit) {
    const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : this.#entries.length;
    return this.#entries.slice(Math.max(0, this.#entries.length - safeLimit));
  }
}

/** Aviso apresentado quando existem entradas mais antigas que não são listadas. */
export function historyTruncationNotice(hiddenCount) {
  return hiddenCount === 1
    ? '(1 entrada anterior não apresentada.)'
    : `(${hiddenCount} entradas anteriores não apresentadas.)`;
}

/**
 * Formata as entradas do histórico para apresentação na CLI.
 *
 * @param {readonly HistoryEntry[]} entries entradas a apresentar (já limitadas)
 * @param {number} total total de entradas existentes no histórico
 * @returns {string[]} linhas a escrever no canal de saída
 */
export function formatHistoryEntries(entries, total) {
  if (total === 0) {
    return [EMPTY_HISTORY_MESSAGE];
  }

  const lines = entries.map((entry) => `${entry.index}) ${entry.expression} = ${entry.result}`);
  const hiddenCount = Math.max(0, total - entries.length);

  if (hiddenCount > 0) {
    lines.unshift(historyTruncationNotice(hiddenCount));
  }

  return lines;
}
