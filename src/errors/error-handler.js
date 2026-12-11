import { ApiError, notFound, validationError } from './api-error.js';
import { ERROR_CODES } from './error-codes.js';

/**
 * Middleware de rota inexistente: garante que 404 também segue o formato de erro.
 */
export function notFoundHandler(req, res, next) {
  const error = notFound();
  error.message = `Rota ${req.method} ${req.originalUrl} não encontrada.`;
  next(error);
}

/**
 * Middleware final de erros: normaliza qualquer falha para o formato
 * `{ error: { code, message, details } }` sem expor detalhes internos.
 */
// eslint-disable-next-line no-unused-vars -- Express identifica o handler de erro pela aridade (4).
export function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const apiError = toApiError(err);

  if (apiError.status >= 500) {
    // Registo interno apenas com a mensagem: nunca com o payload ou stack do cliente.
    console.error(`[error] ${apiError.code}: ${err?.message ?? 'erro desconhecido'}`);
  }

  res
    .status(apiError.status)
    .type('application/json')
    .json(apiError.toResponseBody());
}

/**
 * Converte erros conhecidos (aplicação e parsing do Express) em `ApiError`.
 *
 * @param {unknown} err erro recebido pelo Express
 * @returns {ApiError}
 */
function toApiError(err) {
  if (err instanceof ApiError) {
    return err;
  }

  if (err?.type === 'entity.parse.failed') {
    return validationError(
      [{ field: 'body', message: 'O corpo do pedido não é JSON válido.' }],
      'Corpo do pedido não é JSON válido.',
    );
  }

  if (err?.type === 'entity.too.large') {
    return validationError(
      [{ field: 'body', message: 'O corpo do pedido excede o tamanho máximo permitido.' }],
      'Corpo do pedido excede o tamanho máximo permitido.',
    );
  }

  return new ApiError(ERROR_CODES.INTERNAL_ERROR, 'Erro interno do servidor.');
}
