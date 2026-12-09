#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora de consola.
 *
 * Uso: node src/cli.js (ou npm start)
 * Termina com "sair" ou EOF (Ctrl+D), sempre com código de saída 0.
 */

import { runSession } from './session.js';

try {
  process.exitCode = await runSession({ input: process.stdin, output: process.stdout });
} catch (error) {
  process.stderr.write(`Erro inesperado: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
