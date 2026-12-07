import { once } from 'node:events';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../../src/interfaces/http/app.js';
import { CalculationHistoryService } from '../../src/application/calculationHistoryService.js';
import { InMemoryHistoryRepository } from '../../src/infrastructure/persistence/inMemoryHistoryRepository.js';

const publicDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'public');

/**
 * Sobe a aplicação numa porta efémera com repositório isolado por teste.
 *
 * @param {{
 *   clock?: () => Date,
 *   repository?: import('../../src/application/historyRepository.js').HistoryRepository,
 * }} [options]
 */
export async function startTestServer({ clock, repository = new InMemoryHistoryRepository() } = {}) {
  const historyService = new CalculationHistoryService({ repository, clock });
  const server = createApp({
    historyService,
    publicDir,
    logger: { error() {} },
  });

  server.listen(0, '127.0.0.1');
  await once(server, 'listening');

  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    repository,
    async close() {
      server.close();
      await once(server, 'close');
    },
  };
}

/**
 * Relógio determinístico que avança 1 segundo por chamada.
 * @param {string} startIso
 * @returns {() => Date}
 */
export function createIncrementingClock(startIso = '2024-05-01T10:00:00.000Z') {
  let current = Date.parse(startIso);

  return () => {
    const date = new Date(current);
    current += 1000;
    return date;
  };
}
