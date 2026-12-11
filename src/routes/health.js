import { Router } from 'express';

/**
 * Verificação de disponibilidade do serviço.
 * Contrato: GET /health -> 200 {status: "ok"}.
 */
const healthRouter = Router();

healthRouter.get('/', (req, res) => {
  res.status(200).type('application/json').json({ status: 'ok' });
});

export default healthRouter;
