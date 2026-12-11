import { Router } from 'express';
import healthRouter from './health.js';

/**
 * Router raiz da aplicação.
 *
 * O router de cálculo (`POST /api/v1/calculate`) é adicionado na tarefa
 * seguinte, montado em `/api/v1` com o handler `calculate.js`.
 */
const routes = Router();

routes.use('/health', healthRouter);

export default routes;
