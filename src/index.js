/**
 * Ponto de entrada da aplicação: compõe repositório, serviço e servidor HTTP.
 */
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { JsonTaskRepository } from "./repository/jsonTaskRepository.js";
import { TaskService } from "./application/taskService.js";
import { createAppServer } from "./http/server.js";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const dataFile = process.env.TASKS_DATA_FILE ?? join(rootDir, "data", "tasks.json");
const publicDir = join(rootDir, "public");
const port = Number(process.env.PORT ?? 3000);

const repository = new JsonTaskRepository(dataFile);
const service = new TaskService({ repository });
const server = createAppServer({ service, publicDir });

server.listen(port, () => {
  console.log(`Gerenciador de tarefas em http://localhost:${port}`);
});
