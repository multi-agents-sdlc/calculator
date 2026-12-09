#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora de consola.
 *
 * Uso: pnpm start (ou `node src/index.js`).
 */

import { createCalculatorApp } from './menu.js';

const app = createCalculatorApp({ input: process.stdin, output: process.stdout });

app.start();

process.on('SIGINT', () => {
  app.close();
});
