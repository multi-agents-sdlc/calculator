/**
 * Servidor estático mínimo (sem dependências) para servir a página por HTTP.
 * Necessário porque os módulos ES não carregam a partir de file://.
 *
 * Uso: npm start  (ou: node scripts/serve.mjs 3000)
 */
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const port = Number(process.argv[2] ?? process.env.PORT ?? 3000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = createServer(async (request, response) => {
  try {
    const urlPath = decodeURIComponent((request.url ?? '/').split('?')[0]);
    const relativePath = normalize(urlPath === '/' ? '/index.html' : urlPath).replace(/^([/\\.]+)/, '');
    const filePath = join(root, relativePath);

    if (!filePath.startsWith(root + sep) && filePath !== root) {
      response.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Acesso negado');
      return;
    }

    const info = await stat(filePath);
    if (!info.isFile()) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Não encontrado');
      return;
    }

    response.writeHead(200, {
      'content-type': MIME_TYPES[extname(filePath)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    createReadStream(filePath).pipe(response);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Não encontrado');
  }
});

server.listen(port, () => {
  console.log(`Gerenciador de tarefas em http://localhost:${port}`);
});
