import { createApp } from './app.js';
import { resolvePort } from './config.js';

const port = resolvePort(process.env.PORT);
const app = createApp();

const server = app.listen(port, () => {
  const address = server.address();
  const effectivePort = typeof address === 'object' && address ? address.port : port;
  console.log(`[calculator-api] Servidor a escutar na porta ${effectivePort}`);
});

server.on('error', (error) => {
  console.error(`[calculator-api] Falha ao iniciar o servidor: ${error.message}`);
  process.exitCode = 1;
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
  });
}
