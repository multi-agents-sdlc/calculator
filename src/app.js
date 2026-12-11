import express from 'express';
import { errorHandler, notFoundHandler } from './errors/error-handler.js';
import { JSON_BODY_LIMIT } from './config.js';
import routes from './routes/index.js';

/**
 * Constrói a aplicação Express sem a colocar a escutar (facilita testes).
 *
 * Ordem relevante:
 * 1. parsing de JSON com limite de tamanho;
 * 2. rotas da aplicação;
 * 3. 404 e handler final de erros, ambos no formato `{ error: { code, message, details } }`.
 *
 * @returns {import('express').Express}
 */
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(routes);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
