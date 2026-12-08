import { fileURLToPath, pathToFileURL } from 'node:url';
import { createCalculatorService } from './application/calculator-service.js';
import { createFileHistoryRepository, DEFAULT_MAX_ENTRIES } from './adapters/persistence/file-history-repository.js';
import { createInMemoryHistoryRepository } from './adapters/persistence/in-memory-history-repository.js';
import { createAppServer } from './http/server.js';

export const DEFAULT_HISTORY_FILE = fileURLToPath(
  new URL('../data/calculation-history.json', import.meta.url),
);

/**
 * Composition root: liga o adapter de persistência ao serviço e ao servidor.
 *
 * Configuração por ambiente:
 * - `CALCULATOR_HISTORY_DRIVER`     `file` (defeito) | `memory`
 * - `CALCULATOR_HISTORY_FILE`       caminho do ficheiro (driver `file`)
 * - `CALCULATOR_HISTORY_MAX_ENTRIES número máximo de registos guardados
 * - `PORT`                          porta HTTP (defeito 3000)
 * - `HOST`                          interface (defeito 0.0.0.0)
 *
 * @param {{
 *   env?: Record<string, string | undefined>,
 *   historyRepository?: ReturnType<typeof createFileHistoryRepository>,
 *   logger?: Pick<Console, 'error' | 'log'>,
 * }} [options]
 */
export function buildApplication({
  env = process.env,
  historyRepository,
  logger = console,
} = {}) {
  const maxEntries = Number.parseInt(env.CALCULATOR_HISTORY_MAX_ENTRIES ?? '', 10);
  const resolvedMaxEntries = Number.isInteger(maxEntries) && maxEntries > 0
    ? maxEntries
    : DEFAULT_MAX_ENTRIES;

  const repository = historyRepository ?? (env.CALCULATOR_HISTORY_DRIVER === 'memory'
    ? createInMemoryHistoryRepository({ maxEntries: resolvedMaxEntries })
    : createFileHistoryRepository({
      filePath: env.CALCULATOR_HISTORY_FILE ?? DEFAULT_HISTORY_FILE,
      maxEntries: resolvedMaxEntries,
    }));

  const service = createCalculatorService({ historyRepository: repository, logger });

  return {
    service,
    historyRepository: repository,
    createServer: () => createAppServer({ service, logger }),
  };
}

const isEntryPoint = process.argv[1] !== undefined
  && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntryPoint) {
  const port = Number.parseInt(process.env.PORT ?? '3000', 10);
  const host = process.env.HOST ?? '0.0.0.0';
  const application = buildApplication();
  const server = application.createServer();

  server.listen(port, host, () => {
    console.log(`Calculadora disponível em http://${host}:${port}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
