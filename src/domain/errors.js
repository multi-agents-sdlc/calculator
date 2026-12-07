/**
 * Erros da aplicação.
 *
 * `code` é um identificador estável (usado pelo cliente e nos testes) e
 * `status` é o código HTTP sugerido. A camada HTTP mapeia estes erros para o
 * corpo `{ error: { code, message } }`, nunca expondo detalhes internos.
 */
export class AppError extends Error {
  /**
   * @param {{ code: string, message: string, status?: number }} details
   */
  constructor({ code, message, status = 500 }) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.status = status;
  }
}

/** Input externo inválido (400). */
export class BadRequestError extends AppError {
  constructor(code, message) {
    super({ code, message, status: 400 });
  }
}

/** Dado válido em formato mas que viola uma regra de negócio (422). */
export class ValidationError extends AppError {
  constructor(code, message) {
    super({ code, message, status: 422 });
  }
}

/** Recurso inexistente (404). */
export class NotFoundError extends AppError {
  constructor(code, message) {
    super({ code, message, status: 404 });
  }
}

/** Corpo de pedido acima do limite aceite (413). */
export class PayloadTooLargeError extends AppError {
  constructor(code, message) {
    super({ code, message, status: 413 });
  }
}
