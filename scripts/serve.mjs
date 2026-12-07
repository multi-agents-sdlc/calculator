/**
 * Servidor estático mínimo para abrir a calculadora localmente
 * (módulos ES não carregam via file://).
 */

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

export function createStaticHandler(root = process.cwd()) {
  const base = resolve(root);

  return async function handler(request, response) {
    const pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
    const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
    const target = resolve(join(base, normalize(relative)));

    if (!target.startsWith(base)) {
      response.writeHead(403).end('Forbidden');
      return;
    }

    try {
      const body = await readFile(target);
      response.writeHead(200, {
        'content-type': MIME_TYPES[extname(target)] ?? 'application/octet-stream',
      });
      response.end(body);
    } catch {
      response.writeHead(404).end('Not found');
    }
  };
}

export function start({ root = process.cwd(), port = Number(process.env.PORT ?? 4173) } = {}) {
  const server = createServer(createStaticHandler(root));
  server.listen(port, () => {
    console.log(`Calculadora em http://localhost:${port}`);
  });
  return server;
}

if (process.argv[1] && process.argv[1].endsWith('serve.mjs')) {
  start();
}
