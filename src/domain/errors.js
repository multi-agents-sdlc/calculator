/**
 * Erros de aplicação.
 *
 * Cada erro transporta um `code` estável (contrato para clientes), uma `message`
 * segura para o consumidor e o `status` HTTP sugerido. A camada HTTP apenas
 * traduz estes campos — nunca expõe stack traces nem detalhes internos.
 */
export class AppError extends Error {
  /**
   * @param {string} message
   * @param {{ code?: string, status?: number, details?: Record<string, unknown> }} [options]
   */
  constructor(message, { code = 'INTERNAL_ERROR', status = 500, details } = {}) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.status = status;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

/** Input externo rejeitado na fronteira (formato inválido). */
export class ValidationError extends AppError {
  constructor(message, details) {
    super(message, { code: 'VALIDATION_ERROR', status: 400, details });
  }
}

/** Expressão sintaticamente inválida ou que viola uma regra do domínio. */
export class InvalidExpressionError extends AppError {
  constructor(message = 'Expressão inválida.', details) {
    super(message, { code: 'INVALID_EXPRESSION', status: 422, details });
  }
}

/** Divisão (ou módulo) por zero. Invariante do domínio. */
export class DivisionByZeroError extends AppError {
  constructor(message = 'Não é possível dividir por zero.') {
    super(message, { code: 'DIVISION_BY_ZERO', status: 422 });
  }
}

/** Recurso inexistente. */
export class NotFoundError extends AppError {
  constructor(message = 'Recurso não encontrado.') {
    super(message, { code: 'NOT_FOUND', status: 404 });
  }
}

/** Método HTTP não suportado no recurso pedido. */
export class MethodNotAllowedError extends AppError {
  /** @param {string[]} allow */
  constructor(allow) {
    super('Método não permitido para este recurso.', {
      code: 'METHOD_NOT_ALLOWED',
      status: 405,
      details: { allow },
    });
  }
}

/** Corpo do pedido acima do limite aceite. */
export class PayloadTooLargeError extends AppError {
  constructor(message = 'O corpo do pedido é demasiado grande.') {
    super(message, { code: 'PAYLOAD_TOO_LARGE', status: 413 });
  }
}

/** Persistência do histórico indisponível ou com dados ilegíveis. */
export class HistoryStorageError extends AppError {
  constructor(message = 'O histórico de cálculos está indisponível.', details) {
    super(message, { code: 'HISTORY_UNAVAILABLE', status: 503, details });
  }
}
