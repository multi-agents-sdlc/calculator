import { AppError, NotFoundError, ValidationError } from './appError.js';

/**
 * Terminal middleware for requests that matched no route.
 */
export function notFoundHandler(req, _res, next) {
  next(new NotFoundError(`Route not found: ${req.method} ${req.path}`));
}

/**
 * Translates errors into the single error envelope documented in
 * docs/openapi.yaml: `{ code, message, field? }`. Internal details (stack
 * traces, driver messages, ...) never reach the client.
 */
export function errorHandler(err, _req, res, _next) {
  const mapped = toAppError(err);

  if (mapped.statusCode >= 500) {
    console.error('Unhandled error while serving request:', err);
  }

  res.status(mapped.statusCode).json(mapped.toJSON());
}

/**
 * @param {unknown} err
 * @returns {AppError}
 */
function toAppError(err) {
  if (err instanceof AppError) {
    return err;
  }

  // body-parser rejects malformed JSON before the route handler runs.
  if (err instanceof SyntaxError && 'body' in err) {
    return new ValidationError('Request body must be valid JSON.', 'body');
  }
  if (isPayloadTooLarge(err)) {
    return new ValidationError('Request body is too large.', 'body');
  }

  return new AppError('Unexpected error while processing the request.', {
    statusCode: 500,
    code: 'INTERNAL_ERROR',
  });
}

/**
 * @param {unknown} err
 * @returns {boolean}
 */
function isPayloadTooLarge(err) {
  return (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    /** @type {{ type?: unknown }} */ (err).type === 'entity.too.large'
  );
}
