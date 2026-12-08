#!/usr/bin/env node
import process from 'node:process';
import { runCli } from './main.js';

// Encerramento abrupto (Ctrl+C): a sessão termina de imediato. O histórico é
// apenas memória, por isso não há nada para guardar nem vestígios a limpar.
process.once('SIGINT', () => {
  process.exit(130);
});

process.exitCode = await runCli();
