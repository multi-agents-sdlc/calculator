import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  AppError,
  MethodNotAllowedError,
  NotFoundError,
  PayloadTooLargeError,
  ValidationError,
} from '../domain/errors.js';

const MAX_BODY_BYTES = 16 * 1024;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

/**
 * @param {import('node:http').ServerResponse} response
 * @param {number} status
 * @param {unknown} body
 * @param {Record<string, string>} [headers]
 */
function sendJson(response, status, body, headers = {}) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
    'Cache-Control': 'no-store',
    ...headers,
  });
  response.end(payload);
}

/**
 * Lê o corpo do pedido como JSON, aplicando um limite de tamanho.
 * @param {import('node:http').IncomingMessage} request
 * @returns {Promise<unknown>}
 */
async function readJsonBody(request) {
  /** @type {Buffer[]} */
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += /** @type {Buffer} */ (chunk).length;

    if (size > MAX_BODY_BYTES) {
      throw new PayloadTooLargeError();
    }

    chunks.push(/** @type {Buffer} */ (chunk));
  }

  if (size === 0) {
    throw new ValidationError('O corpo do pedido é obrigatório e deve conter JSON.');
  }

  const text = Buffer.concat(chunks).toString('utf8');

  try {
    return JSON.parse(text);
  } catch {
    throw new ValidationError('O corpo do pedido deve ser JSON válido.');
  }
}

/**
 * @param {import('../domain/calculation.js').Calculation} calculation
 */
function toPayload(calculation) {
  return {
    id: calculation.id,
    expression: calculation.expression,
    result: calculation.result,
    createdAt: calculation.createdAt,
  };
}

/**
 * Servidor HTTP da calculadora.
 *
 * Endpoints:
 * - `POST   /api/calculations`         avalia e persiste um cálculo
 * - `GET    /api/calculations`         lista o histórico (limit/offset)
 * - `GET    /api/calculations/:id`     obtém um cálculo
 * - `DELETE /api/calculations`         limpa o histórico
 * - `GET    /health`                   verificação de vida
 *
 * Erros seguem sempre o formato `{ "error": { "code": "...", "message": "..." } }`.
 *
 * @param {{
 *   service: ReturnType<typeof import('../application/calculator-service.js').createCalculatorService>,
 *   publicDir?: string,
 *   logger?: Pick<Console, 'error'>,
 * }} options
 */
export function createAppServer({ service, publicDir, logger = console } = /** @type {any} */ ({})) {
  if (!service) {
    throw new Error('service é obrigatório para criar o servidor.');
  }

  const staticRoot = resolve(publicDir ?? fileURLToPath(new URL('./public/', import.meta.url)));

  /**
   * Serve os assets estáticos da interface, impedindo path traversal.
   * @param {string} pathname
   * @param {import('node:http').ServerResponse} response
   */
  async function serveStatic(pathname, response) {
    const relative = pathname === '/' ? 'index.html' : pathname;
    const target = resolve(staticRoot, `.${relative}`);

    if (target !== staticRoot && !target.startsWith(`${staticRoot}${sep}`)) {
      throw new NotFoundError('Recurso não encontrado.');
    }

    let content;

    try {
      content = await readFile(target);
    } catch {
      throw new NotFoundError('Recurso não encontrado.');
    }

    response.writeHead(200, {
      'Content-Type': CONTENT_TYPES[extname(target)] ?? 'application/octet-stream',
      'Content-Length': content.length,
      'Cache-Control': 'no-cache',
    });
    response.end(content);
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   */
  async function handle(request, response) {
    const method = request.method ?? 'GET';
    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    const { pathname } = url;

    if (pathname === '/health') {
      if (method !== 'GET') {
        throw new MethodNotAllowedError(['GET']);
      }

      sendJson(response, 200, { status: 'ok' });
      return;
    }

    if (pathname === '/api/calculations') {
      if (method === 'POST') {
        const body = await readJsonBody(request);

        if (body === null || typeof body !== 'object' || Array.isArray(body)) {
          throw new ValidationError('O corpo do pedido deve ser um objeto JSON.');
        }

        const { expression } = /** @type {{ expression?: unknown }} */ (body);

        if (typeof expression !== 'string') {
          throw new ValidationError('O campo "expression" é obrigatório e deve ser texto.');
        }

        const { calculation, stored } = await service.calculate(expression);
        const headers = stored
          ? { Location: `/api/calculations/${encodeURIComponent(calculation.id)}` }
          : {};

        sendJson(response, stored ? 201 : 200, { data: toPayload(calculation), stored }, headers);
        return;
      }

      if (method === 'GET') {
        const page = await service.listHistory({
          limit: url.searchParams.get('limit') ?? undefined,
          offset: url.searchParams.get('offset') ?? undefined,
        });

        sendJson(response, 200, {
          data: page.items.map(toPayload),
          meta: { total: page.total, limit: page.limit, offset: page.offset },
        });
        return;
      }

      if (method === 'DELETE') {
        const { removed } = await service.clearHistory();
        sendJson(response, 200, { removed });
        return;
      }

      throw new MethodNotAllowedError(['GET', 'POST', 'DELETE']);
    }

    const entryMatch = /^\/api\/calculations\/([^/]+)$/.exec(pathname);

    if (entryMatch !== null) {
      if (method !== 'GET') {
        throw new MethodNotAllowedError(['GET']);
      }

      const entry = await service.getHistoryEntry(decodeURIComponent(entryMatch[1]));

      if (entry === null) {
        throw new NotFoundError('Cálculo não encontrado.');
      }

      sendJson(response, 200, { data: toPayload(entry) });
      return;
    }

    if (pathname.startsWith('/api/')) {
      throw new NotFoundError('Recurso não encontrado.');
    }

    if (method !== 'GET') {
      throw new MethodNotAllowedError(['GET']);
    }

    await serveStatic(pathname, response);
  }

  /**
   * @param {unknown} error
   * @param {import('node:http').ServerResponse} response
   */
  function handleError(error, response) {
    if (response.headersSent) {
      response.destroy();
      return;
    }

    if (error instanceof AppError) {
      const headers = {};

      if (error.code === 'METHOD_NOT_ALLOWED') {
        const allow = /** @type {{ allow?: string[] }} */ (error.details ?? {}).allow;
        if (allow) {
          headers.Allow = allow.join(', ');
        }
      }

      sendJson(response, error.status, {
        error: { code: error.code, message: error.message },
      }, headers);
      return;
    }

    logger.error?.('[http] erro inesperado', error);
    sendJson(response, 500, {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Ocorreu um erro inesperado. Tenta novamente.',
      },
    });
  }

  return createServer((request, response) => {
    handle(request, response).catch((error) => handleError(error, response));
  });
}
