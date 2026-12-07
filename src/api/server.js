import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

import { NotFoundError } from '../application/taskService.js';
import { ValidationError } from '../domain/task.js';

const API_TASK_PATH = /^\/api\/tasks\/([^/]+)$/;
const MAX_BODY_BYTES = 100_000;
const CONTENT_TYPES = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.ico', 'image/x-icon'],
]);

/**
 * Erro de transporte HTTP (formato de requisicao), distinto de erro de dominio.
 */
class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

function sendJson(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(body);
}

function sendError(res, status, code, message, details) {
  sendJson(res, status, {
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
  });
}

function sendEmpty(res, status) {
  res.writeHead(status, { 'Cache-Control': 'no-store' });
  res.end();
}

function methodNotAllowed(res, allowed) {
  res.setHeader('Allow', allowed.join(', '));
  sendError(res, 405, 'method_not_allowed', `Metodos aceitos: ${allowed.join(', ')}.`);
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new HttpError(413, 'payload_too_large', 'Corpo da requisicao muito grande.');
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (raw.length === 0) return {};

  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'invalid_json', 'Envie um JSON valido no corpo da requisicao.');
  }
}

async function serveStatic(res, rootDir, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    sendError(res, 400, 'invalid_path', 'Caminho invalido.');
    return;
  }

  const relative = decoded === '/' ? 'index.html' : decoded.replace(/^\/+/, '');
  const target = resolve(rootDir, relative);
  if (target !== rootDir && !target.startsWith(`${rootDir}${sep}`)) {
    sendError(res, 404, 'not_found', 'Arquivo nao encontrado.');
    return;
  }

  try {
    const file = await readFile(target);
    res.writeHead(200, {
      'Content-Type': CONTENT_TYPES.get(extname(target).toLowerCase()) ?? 'application/octet-stream',
      'Content-Length': file.length,
      'Cache-Control': 'no-cache',
    });
    res.end(file);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'EISDIR') {
      sendError(res, 404, 'not_found', 'Arquivo nao encontrado.');
      return;
    }
    throw error;
  }
}

function mapError(res, error) {
  if (error instanceof HttpError) {
    sendError(res, error.status, error.code, error.message);
    return;
  }
  if (error instanceof ValidationError) {
    sendError(res, 422, 'validation_error', error.message, error.details);
    return;
  }
  if (error instanceof NotFoundError) {
    sendError(res, 404, 'not_found', error.message);
    return;
  }
  console.error('[api] erro inesperado:', error);
  sendError(res, 500, 'internal_error', 'Erro interno ao processar a requisicao.');
}

async function handle(req, res, taskService, rootDir) {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const pathname = url.pathname;

  if (pathname === '/api/health') {
    if (req.method !== 'GET') {
      methodNotAllowed(res, ['GET']);
      return;
    }
    sendJson(res, 200, { status: 'ok' });
    return;
  }

  if (pathname === '/api/tasks') {
    if (req.method === 'GET') {
      const tasks = await taskService.list();
      sendJson(res, 200, { tasks });
      return;
    }
    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const task = await taskService.create(body);
      sendJson(res, 201, task, { Location: `/api/tasks/${encodeURIComponent(task.id)}` });
      return;
    }
    methodNotAllowed(res, ['GET', 'POST']);
    return;
  }

  const taskMatch = API_TASK_PATH.exec(pathname);
  if (taskMatch) {
    const id = decodeURIComponent(taskMatch[1]);
    if (req.method === 'GET') {
      sendJson(res, 200, await taskService.get(id));
      return;
    }
    if (req.method === 'PUT') {
      const body = await readJsonBody(req);
      sendJson(res, 200, await taskService.update(id, body));
      return;
    }
    if (req.method === 'DELETE') {
      await taskService.remove(id);
      sendEmpty(res, 204);
      return;
    }
    methodNotAllowed(res, ['GET', 'PUT', 'DELETE']);
    return;
  }

  if (pathname.startsWith('/api/')) {
    sendError(res, 404, 'not_found', 'Recurso nao encontrado.');
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    methodNotAllowed(res, ['GET', 'HEAD']);
    return;
  }

  await serveStatic(res, rootDir, pathname);
}

/**
 * Cria o servidor HTTP com a API de tarefas e o servico de arquivos estaticos.
 */
export function createApp({ taskService, publicDir }) {
  if (!taskService) throw new Error('createApp requer taskService.');
  if (!publicDir) throw new Error('createApp requer publicDir.');
  const rootDir = resolve(publicDir);

  return createServer((req, res) => {
    handle(req, res, taskService, rootDir).catch((error) => {
      if (res.headersSent) {
        res.end();
        return;
      }
      mapError(res, error);
    });
  });
}
