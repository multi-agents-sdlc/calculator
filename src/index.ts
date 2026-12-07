import { startRepl } from './cli/repl.js';

startRepl().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Erro inesperado: ${message}\n`);
  process.exitCode = 1;
});
