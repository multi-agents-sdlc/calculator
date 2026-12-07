/**
 * Camada HTTP: valida formato do pedido, chama os casos de uso e converte
 * resultados/erros em respostas. Não contém regras de negócio.
 */
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { TaskNotFoundError, TaskValidationError } from "../domain/task.js";

const MAX_BODY_BYTES = 100 * 1024;

const STATIC_CONTENT_TYPES = Object.freeze({
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
});

export class HttpError extends Error {
  /** @param {number} status @param {string} code @param {string} message */
  constructor(status, code, message) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

/**
 * @param {{ service: object, publicDir?: string, logger?: Console }} deps
 * @returns {import("node:http").Server}
 */
export function createAppServer({ service, publicDir, logger = console } = {}) {
  if (!service) throw new TypeError("createAppServer requer um service.");

  return createServer(async (request, response) => {
    try {
      const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
      await route({ service, publicDir, request, response, url });
    } catch (error) {
      sendError({ response, error, logger });
    }
  });
}

async function route({ service, publicDir, request, response, url }) {
  const { pathname } = url;
  const method = request.method ?? "GET";

  if (pathname === "/api/tasks" || pathname === "/api/tasks/") {
    if (method === "GET") {
      const tasks = await service.listTasks({
        projectId: url.searchParams.get("projectId"),
        status: url.searchParams.get("status"),
      });
      return sendJson(response, 200, { data: tasks });
    }

    if (method === "POST") {
      const body = await readJsonBody(request);
      const task = await service.createTask(body);
      return sendJson(response, 201, { data: task }, { Location: `/api/tasks/${task.id}` });
    }

    return sendMethodNotAllowed(response, ["GET", "POST"]);
  }

  const taskMatch = /^\/api\/tasks\/([^/]+)\/?$/.exec(pathname);
  if (taskMatch) {
    const id = decodeURIComponent(taskMatch[1]);

    if (method === "GET") {
      return sendJson(response, 200, { data: await service.getTask(id) });
    }
    if (method === "PUT") {
      const body = await readJsonBody(request);
      return sendJson(response, 200, { data: await service.replaceTask(id, body) });
    }
    if (method === "PATCH") {
      const body = await readJsonBody(request);
      return sendJson(response, 200, { data: await service.updateTask(id, body) });
    }
    if (method === "DELETE") {
      await service.deleteTask(id);
      response.writeHead(204);
      response.end();
      return undefined;
    }

    return sendMethodNotAllowed(response, ["GET", "PUT", "PATCH", "DELETE"]);
  }

  if (pathname.startsWith("/api/")) {
    throw new HttpError(404, "NOT_FOUND", "Recurso não encontrado.");
  }

  if (method !== "GET" && method !== "HEAD") {
    return sendMethodNotAllowed(response, ["GET", "HEAD"]);
  }

  return serveStatic({ request, response, pathname, publicDir });
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new HttpError(413, "PAYLOAD_TOO_LARGE", "O corpo do pedido é muito grande.");
    }
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (raw === "") return {};

  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, "INVALID_JSON", "O corpo do pedido não é um JSON válido.");
  }
}

async function serveStatic({ request, response, pathname, publicDir }) {
  if (!publicDir) {
    throw new HttpError(404, "NOT_FOUND", "Recurso não encontrado.");
  }

  const relativePath = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
  const rootDir = resolve(publicDir);
  const filePath = resolve(join(rootDir, relativePath.replace(/\/+$/, "")));
  const isInsidePublicDir = filePath === rootDir || filePath.startsWith(`${rootDir}${sep}`);

  if (!isInsidePublicDir) {
    throw new HttpError(403, "FORBIDDEN", "Acesso negado ao recurso.");
  }

  let target = filePath;
  let fileStat;
  try {
    fileStat = await stat(target);
    if (fileStat.isDirectory()) {
      target = join(target, "index.html");
      fileStat = await stat(target);
    }
  } catch {
    throw new HttpError(404, "NOT_FOUND", "Recurso não encontrado.");
  }

  const contentType = STATIC_CONTENT_TYPES[extname(target)] ?? "application/octet-stream";
  const body = await readFile(target);

  response.writeHead(200, {
    "content-type": contentType,
    "content-length": fileStat.size,
    "cache-control": "no-cache",
  });

  if (request.method === "HEAD") {
    response.end();
    return undefined;
  }

  response.end(body);
  return undefined;
}

function sendJson(response, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    ...headers,
  });
  response.end(body);
  return undefined;
}

function sendMethodNotAllowed(response, allowedMethods) {
  const body = JSON.stringify({
    error: { code: "METHOD_NOT_ALLOWED", message: "Método não suportado para este recurso." },
  });
  response.writeHead(405, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(body),
    allow: allowedMethods.join(", "),
  });
  response.end(body);
  return undefined;
}

function sendError({ response, error, logger }) {
  if (response.headersSent) {
    response.destroy();
    return;
  }

  if (error instanceof TaskValidationError) {
    sendJson(response, 422, {
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    });
    return;
  }

  if (error instanceof TaskNotFoundError) {
    sendJson(response, 404, {
      error: { code: error.code, message: error.message },
    });
    return;
  }

  if (error instanceof HttpError) {
    sendJson(response, error.status, {
      error: { code: error.code, message: error.message },
    });
    return;
  }

  logger?.error?.("Erro inesperado ao processar pedido", error);
  sendJson(response, 500, {
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "Não foi possível concluir a operação.",
    },
  });
}
