/**
 * Códigos de erro estáveis do contrato da API (ver docs/openapi.yaml).
 * Cada código tem um estado HTTP associado, mantendo o formato de erro
 * `{ error: { code, message, details } }` consistente em todas as respostas.
 */

export const ERROR_CODES = Object.freeze({
  /** Payload inválido: campos ausentes, tipo errado, NaN/Infinity. HTTP 400. */
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  /** Operação aritmética não suportada. HTTP 400. */
  UNSUPPORTED_OPERATION: 'UNSUPPORTED_OPERATION',
  /** Método HTTP não permitido no recurso. HTTP 405. */
  METHOD_NOT_ALLOWED: 'METHOD_NOT_ALLOWED',
  /** Divisor igual a zero. HTTP 422. */
  DIVISION_BY_ZERO: 'DIVISION_BY_ZERO',
  /** Falha inesperada do servidor. HTTP 500. */
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  /** Rota inexistente. HTTP 404. */
  NOT_FOUND: 'NOT_FOUND',
});

/** Estado HTTP devolvido para cada código de erro. */
export const HTTP_STATUS_BY_ERROR_CODE = Object.freeze({
  [ERROR_CODES.VALIDATION_ERROR]: 400,
  [ERROR_CODES.UNSUPPORTED_OPERATION]: 400,
  [ERROR_CODES.METHOD_NOT_ALLOWED]: 405,
  [ERROR_CODES.DIVISION_BY_ZERO]: 422,
  [ERROR_CODES.INTERNAL_ERROR]: 500,
  [ERROR_CODES.NOT_FOUND]: 404,
});

/** Operações aritméticas suportadas pelo endpoint de cálculo. */
export const SUPPORTED_OPERATIONS = Object.freeze([
  'add',
  'subtract',
  'multiply',
  'divide',
]);
