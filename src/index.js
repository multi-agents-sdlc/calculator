#!/usr/bin/env node
import process from 'node:process';
import { startCli } from './cli.js';

startCli()
  .then((exitCode) => {
    process.exitCode = exitCode;
  })
  .catch((error) => {
    process.stderr.write(`Erro inesperado: ${error.message}\n`);
    process.exitCode = 1;
  });
