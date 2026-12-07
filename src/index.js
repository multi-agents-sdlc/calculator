#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora de terminal.
 */

import { startCli } from './cli.js';

startCli().catch((error) => {
  process.stderr.write(`Erro ao iniciar a calculadora: ${error?.message ?? 'erro inesperado'}\n`);
  process.exitCode = 1;
});
