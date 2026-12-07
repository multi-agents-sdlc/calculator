import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createApp } from './interfaces/http/app.js';
import { CalculationHistoryService } from './application/calculationHistoryService.js';
import { JsonFileHistoryRepository } from './infrastructure/persistence/jsonFileHistoryRepository.js';
import { InMemoryHistoryRepository } from './infrastructure/persistence/inMemoryHistoryRepository.js';

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

const port = Number(process.env.PORT ?? 3000);
const historyFile = process.env.HISTORY_FILE ?? join(projectRoot, 'data', 'history.json');
const publicDir = process.env.PUBLIC_DIR ?? join(projectRoot, 'public');

const repository =
  process.env.HISTORY_STORE === 'memory'
    ? new InMemoryHistoryRepository()
    : new JsonFileHistoryRepository({ filePath: historyFile });

const historyService = new CalculationHistoryService({ repository });
const server = createApp({ historyService, publicDir });

server.listen(port, () => {
  console.log(`Calculadora disponível em http://localhost:${port}`);
  console.log(
    process.env.HISTORY_STORE === 'memory'
      ? 'Histórico em memória (não persistente).'
      : `Histórico persistido em ${historyFile}`,
  );
});
