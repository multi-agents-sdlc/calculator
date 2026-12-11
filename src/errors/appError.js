/**
 * Base class for every error the API knows how to translate into a response.
 *
 * Errors carry a stable `code` (part of the public contract), an HTTP status and
 * an optional `field` pointing at the offending request field.
 */
export class AppError extends Error {
  /**
   * @param {string} message Human readable, safe to expose to clients.
   * @param {object} options
   * @param {number} options.statusCode HTTP status code.
   * @param {string} options.code Stable machine readable code.
   * @param {string} [options.field] Request field that caused the failure.
   */
  constructor(message, { statusCode, code, field }) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.field = field;
  }

  /**
   * Public representation of the error (never includes a stack trace).
   * @returns {{ code: string, message: string, field?: string }}
   */
  toJSON() {
    const body = { code: this.code, message: this.message };
    if (this.field !== undefined) {
      body.field = this.field;
    }
    return body;
  }
}

export class ValidationError extends AppError {
  /**
   * @param {string} message
   * @param {string} [field]
   */
  constructor(message, field) {
    super(message, { statusCode: 400, code: 'VALIDATION_ERROR', field });
  }
}

export class InvalidOperationError extends AppError {
  /**
   * @param {unknown} operation
   * @param {readonly string[]} supportedOperations
   */
  constructor(operation, supportedOperations) {
    super(
      `Unsupported operation. Supported operations are: ${supportedOperations.join(', ')}.`,
      { statusCode: 400, code: 'INVALID_OPERATION', field: 'operation' },
    );
    this.supportedOperations = [...supportedOperations];
  }

  toJSON() {
    return { ...super.toJSON(), supportedOperations: this.supportedOperations };
  }
}

export class DivisionByZeroError extends AppError {
  constructor() {
    super('Division by zero is not allowed.', {
      statusCode: 422,
      code: 'DIVISION_BY_ZERO',
      field: 'operands[1]',
    });
  }
}

export class NotFoundError extends AppError {
  /**
   * @param {string} [message]
   */
  constructor(message = 'Resource not found.') {
    super(message, { statusCode: 404, code: 'NOT_FOUND' });
  }
}
