import { ERROR_CODES, HTTP_STATUS_BY_ERROR_CODE } from './error-codes.js';

/**
 * Erro de aplicação com código estável e estado HTTP associado.
 * A serialização segue o contrato de erro: `{ error: { code, message, details } }`.
 */
export class ApiError extends Error {
  /**
   * @param {string} code código de erro do contrato (ver `ERROR_CODES`)
   * @param {string} message mensagem segura para o consumidor
   * @param {object|null} [details] contexto adicional (nunca inclui stack trace)
   */
  constructor(code, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = HTTP_STATUS_BY_ERROR_CODE[code] ?? 500;
    this.details = details;
  }

  /** Corpo de resposta previsto no contrato. */
  toResponseBody() {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
      },
    };
  }
}

/**
 * @param {Array<{field: string, message: string}>} fields campos inválidos
 * @param {string} [message] mensagem legível para o consumidor
 */
export function validationError(fields, message = 'Payload inválido.') {
  return new ApiError(ERROR_CODES.VALIDATION_ERROR, message, { fields });
}

/**
 * @param {unknown} operation operação recebida
 * @param {readonly string[]} supportedOperations operações válidas
 */
export function unsupportedOperation(operation, supportedOperations) {
  return new ApiError(
    ERROR_CODES.UNSUPPORTED_OPERATION,
    `Operação "${String(operation)}" não suportada. Operações válidas: ${supportedOperations.join(
      ', ',
    )}.`,
    { operation: operation ?? null, supportedOperations: [...supportedOperations] },
  );
}

/** Divisão por zero (regra aritmética, HTTP 422). */
export function divisionByZero() {
  return new ApiError(
    ERROR_CODES.DIVISION_BY_ZERO,
    'Divisão por zero não é permitida.',
  );
}

/**
 * @param {string[]} allowedMethods métodos permitidos no recurso
 */
export function methodNotAllowed(allowedMethods) {
  return new ApiError(
    ERROR_CODES.METHOD_NOT_ALLOWED,
    `Método HTTP não permitido. Métodos permitidos: ${allowedMethods.join(', ')}.`,
    { allowedMethods: [...allowedMethods] },
  );
}

export function notFound() {
  return new ApiError(ERROR_CODES.NOT_FOUND, 'Recurso não encontrado.');
}
