/**
 * Validacao e normalizacao de entrada do utilizador.
 *
 * Toda a entrada externa e tratada como nao confiavel: nada e convertido
 * sem verificacao explicita e cada falha devolve uma mensagem segura.
 */

import { INVALID_OPERAND } from './messages.js';

export type ParseResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly message: string };

/**
 * Aceita inteiros e decimais com ponto ou virgula como separador decimal.
 * Rejeita notacao cientifica, hexadecimal, espacos internos e texto.
 */
const NUMBER_PATTERN = /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/;

/**
 * Valida e converte um operando introduzido pelo utilizador.
 */
export function parseOperand(raw: string): ParseResult<number> {
  const normalized = raw.trim();

  if (!NUMBER_PATTERN.test(normalized)) {
    return { ok: false, message: INVALID_OPERAND };
  }

  const value = Number(normalized.replace(',', '.'));

  if (!Number.isFinite(value)) {
    return { ok: false, message: INVALID_OPERAND };
  }

  return { ok: true, value };
}
