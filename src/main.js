#!/usr/bin/env node
import { runSession } from './session.js';

try {
  const { exitCode } = await runSession({
    input: process.stdin,
    output: process.stdout,
  });

  // Saída explícita (comando de saída) e EOF são encerramentos de sucesso.
  process.exitCode = exitCode;
} catch (error) {
  // Nunca expor stack trace ao utilizador.
  const message = error instanceof Error ? error.message : String(error);
  process.stdout.write(`Erro inesperado: ${message}\n`);
  process.exitCode = 1;
}
