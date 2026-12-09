#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora de consola.
 *
 * Uso: `npm start` (ou `node bin/calculator.js`).
 * Sem autenticação, sem rede e sem acesso a ficheiros.
 */

import process from "node:process";

import { runSession } from "../src/cli.js";

const exitCode = await runSession({ input: process.stdin, output: process.stdout });

process.exitCode = exitCode;
