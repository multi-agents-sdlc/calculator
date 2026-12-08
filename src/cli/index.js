#!/usr/bin/env node

/**
 * Ponto de entrada da calculadora em terminal.
 */

import { runCli } from './run.js';

process.on('uncaughtException', (error) => {
  process.stderr.write(`Erro fatal: ${error?.message ?? error}\n`);
  process.exitCode = 1;
});

runCli();
