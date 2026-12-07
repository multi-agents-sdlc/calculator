import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { createApp } from './api/server.js';
import { TaskService } from './application/taskService.js';
import { FileTaskRepository } from './infrastructure/fileTaskRepository.js';

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const dataFile = process.env.TASKS_FILE ?? join(projectRoot, 'data', 'tasks.json');
const publicDir = join(projectRoot, 'public');
const port = Number(process.env.PORT ?? 3000);

const repository = new FileTaskRepository({ filePath: dataFile });
const taskService = new TaskService({ repository });
const server = createApp({ taskService, publicDir });

server.listen(port, () => {
  console.log(`Gerenciador de tarefas em http://localhost:${port}`);
  console.log(`Dados persistidos em ${dataFile}`);
});
