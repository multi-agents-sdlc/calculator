import { randomUUID } from 'node:crypto';

import { ValidationError } from './errors.js';

/**
 * Limites de tamanho para não guardar histórico ilimitado nem dados inúteis.
 */
export const HISTORY_LIMITS = Object.freeze({
  maxExpressionLength: 500,
  maxResultLength: 200,
  maxIdLength: 100,
});

/**
 * Normaliza um instante para ISO-8601 em UTC (comparável lexicograficamente).
 *
 * @param {unknown} value
 * @param {string} [field]
 * @returns {string}
 */
export function toIsoTimestamp(value, field = 'createdAt') {
  if (value === undefined || value === null || value === '') {
    throw new ValidationError(`A data "${field}" é obrigatória.`, field);
  }

  const date = value instanceof Date ? new Date(value.getTime()) : new Date(/** @type {string} */ (value));

  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(`A data "${field}" é inválida.`, field);
  }

  return date.toISOString();
}

/**
 * Normaliza o identificador de um cálculo.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeId(value) {
  if (typeof value !== 'string') {
    throw new ValidationError('O identificador do cálculo tem de ser texto.', 'id');
  }

  const id = value.trim();

  if (id === '') {
    throw new ValidationError('O identificador do cálculo é obrigatório.', 'id');
  }

  if (id.length > HISTORY_LIMITS.maxIdLength) {
    throw new ValidationError(
      `O identificador do cálculo não pode exceder ${HISTORY_LIMITS.maxIdLength} caracteres.`,
      'id',
    );
  }

  return id;
}

/**
 * @param {unknown} value
 * @param {{ field: string, maxLength: number }} options
 * @returns {string}
 */
function normalizeText(value, { field, maxLength }) {
  if (value === undefined || value === null) {
    throw new ValidationError(`O campo "${field}" é obrigatório.`, field);
  }

  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new ValidationError(`O campo "${field}" tem de ser um número finito.`, field);
    }

    return String(value);
  }

  if (typeof value !== 'string') {
    throw new ValidationError(`O campo "${field}" tem de ser texto ou número.`, field);
  }

  const text = value.trim();

  if (text === '') {
    throw new ValidationError(`O campo "${field}" é obrigatório.`, field);
  }

  if (text.length > maxLength) {
    throw new ValidationError(`O campo "${field}" não pode exceder ${maxLength} caracteres.`, field);
  }

  return text;
}

/**
 * Cria uma entrada de histórico imutável a partir de um cálculo efetuado.
 *
 * @param {{ id?: unknown, expression?: unknown, result?: unknown, createdAt?: unknown }} input
 * @param {{ now?: () => Date | string, generateId?: () => string }} [deps]
 * @returns {Readonly<{ id: string, expression: string, result: string, createdAt: string }>}
 */
export function createHistoryEntry(input, { now = () => new Date(), generateId = () => randomUUID() } = {}) {
  if (input === null || typeof input !== 'object') {
    throw new ValidationError('O cálculo a guardar é obrigatório.', 'entry');
  }

  const expression = normalizeText(input.expression, {
    field: 'expression',
    maxLength: HISTORY_LIMITS.maxExpressionLength,
  });
  const result = normalizeText(input.result, {
    field: 'result',
    maxLength: HISTORY_LIMITS.maxResultLength,
  });
  const createdAt = input.createdAt === undefined ? toIsoTimestamp(now(), 'createdAt') : toIsoTimestamp(input.createdAt, 'createdAt');
  const id = normalizeId(input.id === undefined ? generateId() : input.id);

  return Object.freeze({ id, expression, result, createdAt });
}

/**
 * Ordena entradas da mais antiga para a mais recente, com desempate estável por id.
 *
 * @param {{ createdAt: string, id: string }} a
 * @param {{ createdAt: string, id: string }} b
 * @returns {number}
 */
export function compareEntries(a, b) {
  const byDate = Date.parse(a.createdAt) - Date.parse(b.createdAt);

  if (byDate !== 0) {
    return byDate;
  }

  return a.id.localeCompare(b.id);
}
