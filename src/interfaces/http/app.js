import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import {
  AppError,
  BadRequestError,
  NotFoundError,
  PayloadTooLargeError,
  ValidationError,
} from '../../domain/errors.js';

const MAX_BODY_BYTES = 8 * 1024;
const DEFAULT_USER_ID = 'local-user';
const USER_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const METHOD_NOT_ALLOWED = 'method_not_allowed';

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};

/**
 * Cria o servidor HTTP com as rotas da API e os ficheiros estáticos do
 * frontend. Todo o input externo é validado nesta fronteira.
 *
 * @param {{
 *   historyService: import('../../application/calculationHistoryService.js').CalculationHistoryService,
 *   publicDir: string,
 *   logger?: Pick<Console, 'error'>,
 * }} options
 * @returns {import('node:http').Server}
 */
export function createApp({ historyService, publicDir, logger = console }) {
  if (!historyService) {
    throw new TypeError('createApp requer um historyService.');
  }

  const staticRoot = resolve(publicDir);

  return createServer((request, response) => {
    handleRequest(request, response).catch((error) => {
      sendError(error, response, logger, request.method);
    });
  });

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   */
  async function handleRequest(request, response) {
    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);

    if (url.pathname === '/api/health') {
      assertMethod(request.method, ['GET']);
      sendJson(response, 200, { status: 'ok' });
      return;
    }

    if (url.pathname === '/api/calculations') {
      await handleCalculations(request, response, url);
      return;
    }

    if (url.pathname.startsWith('/api/')) {
      throw new NotFoundError('route_not_found', 'Rota inexistente.');
    }

    await serveStatic(request, response, url, staticRoot);
  }

  /**
   * @param {import('node:http').IncomingMessage} request
   * @param {import('node:http').ServerResponse} response
   * @param {URL} url
   */
  async function handleCalculations(request, response, url) {
    const userId = resolveUserId(request.headers['x-user-id']);

    if (request.method === 'POST') {
      const body = await readJsonBody(request);

      if (!body || typeof body.expression !== 'string') {
        throw new ValidationError('expression_required', 'Indica a expressão a calcular.');
      }

      const calculation = await historyService.recordCalculation({
        userId,
        expression: body.expression,
      });

      response.setHeader('Location', `/api/calculations/${encodeURIComponent(calculation.id)}`);
      sendJson(response, 201, calculation);
      return;
    }

    if (request.method === 'GET') {
      const collection = await historyService.listHistory({
        userId,
        limit: parseIntegerQuery(url, 'limit', 20),
        offset: parseIntegerQuery(url, 'offset', 0),
      });

      sendJson(response, 200, collection);
      return;
    }

    response.setHeader('Allow', 'GET, POST');
    throw new NotFoundError(METHOD_NOT_ALLOWED, 'Método não suportado nesta rota.');
  }
}

/**
 * @param {string | string[] | undefined} headerValue
 * @returns {string}
 */
export function resolveUserId(headerValue) {
  if (headerValue === undefined) {
    return DEFAULT_USER_ID;
  }

  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  const userId = String(raw).trim();

  if (!USER_ID_PATTERN.test(userId)) {
    throw new BadRequestError(
      'invalid_user_id',
      'O cabeçalho X-User-Id deve ter entre 1 e 64 caracteres alfanuméricos, "-" ou "_".',
    );
  }

  return userId;
}

/**
 * @param {URL} url
 * @param {string} name
 * @param {number} fallback
 * @returns {number}
 */
function parseIntegerQuery(url, name, fallback) {
  const raw = url.searchParams.get(name);

  if (raw === null) {
    return fallback;
  }

  if (!/^\d+$/.test(raw)) {
    throw new ValidationError(
      `invalid_${name}`,
      `O parâmetro "${name}" deve ser um inteiro não negativo.`,
    );
  }

  return Number(raw);
}

/**
 * @param {string | undefined} method
 * @param {string[]} allowed
 */
function assertMethod(method, allowed) {
  if (!method || !allowed.includes(method)) {
    throw new BadRequestError(METHOD_NOT_ALLOWED, 'Método não suportado nesta rota.');
  }
}

/**
 * Lê o corpo JSON com limite de tamanho.
 *
 * @param {import('node:http').IncomingMessage} request
 * @returns {Promise<Record<string, unknown> | null>}
 */
function readJsonBody(request) {
  return new Promise((resolveBody, rejectBody) => {
    /** @type {Buffer[]} */
    const chunks = [];
    let size = 0;
    let settled = false;

    request.on('data', (chunk) => {
      if (settled) return;

      size += chunk.length;

      if (size > MAX_BODY_BYTES) {
        settled = true;
        rejectBody(
          new PayloadTooLargeError(
            'payload_too_large',
            `O corpo do pedido não pode exceder ${MAX_BODY_BYTES} bytes.`,
          ),
        );
        request.destroy();
        return;
      }

      chunks.push(chunk);
    });

    request.on('error', (error) => {
      if (settled) return;
      settled = true;
      rejectBody(error);
    });

    request.on('end', () => {
      if (settled) return;
      settled = true;

      const raw = Buffer.concat(chunks).toString('utf8');

      if (raw.trim().length === 0) {
        resolveBody(null);
        return;
      }

      try {
        const parsed = JSON.parse(raw);

        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new ValidationError('invalid_json', 'O corpo do pedido deve ser um objeto JSON.');
        }

        resolveBody(/** @type {Record<string, unknown>} */ (parsed));
      } catch (error) {
        if (error instanceof AppError) {
          rejectBody(error);
          return;
        }

        rejectBody(new BadRequestError('invalid_json', 'O corpo do pedido não é JSON válido.'));
      }
    });
  });
}

/**
 * @param {import('node:http').IncomingMessage} request
 * @param {import('node:http').ServerResponse} response
 * @param {URL} url
 * @param {string} staticRoot
 */
async function serveStatic(request, response, url, staticRoot) {
  assertMethod(request.method, ['GET', 'HEAD']);

  const pathname = decodeURIComponent(url.pathname);
  const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const filePath = resolve(join(staticRoot, relativePath));

  if (!filePath.startsWith(`${staticRoot}${sep}`) && filePath !== staticRoot) {
    throw new NotFoundError('not_found', 'Ficheiro não encontrado.');
  }

  let contents;

  try {
    contents = await readFile(filePath);
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code === 'ENOENT') {
      throw new NotFoundError('not_found', 'Ficheiro não encontrado.');
    }

    throw error;
  }

  response.writeHead(200, {
    'Content-Type': CONTENT_TYPES[extname(filePath)] ?? 'application/octet-stream',
    'Content-Length': contents.length,
    'Cache-Control': 'no-cache',
  });
  response.end(request.method === 'HEAD' ? undefined : contents);
}

/**
 * @param {import('node:http').ServerResponse} response
 * @param {number} status
 * @param {unknown} payload
 */
function sendJson(response, status, payload) {
  const body = JSON.stringify(payload) + '\n';
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  });
  response.end(body);
}

/**
 * Mapeia erros conhecidos para respostas estáveis; falhas inesperadas ficam
 * como 500 e são registadas apenas no servidor.
 *
 * @param {unknown} error
 * @param {import('node:http').ServerResponse} response
 * @param {Pick<Console, 'error'>} logger
 * @param {string | undefined} method
 */
function sendError(error, response, logger, method) {
  if (response.headersSent) {
    response.destroy();
    return;
  }

  if (error instanceof AppError) {
    if (error.code === METHOD_NOT_ALLOWED) {
      response.setHeader('Allow', method === 'POST' ? 'GET' : 'GET, POST');
    }

    sendJson(response, error.status, {
      error: { code: error.code, message: error.message },
    });
    return;
  }

  logger.error?.('[api] erro inesperado', error);
  sendJson(response, 500, {
    error: { code: 'internal_error', message: 'Erro interno. Tenta novamente.' },
  });
}
