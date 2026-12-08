#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora de terminal.
 *
 * Uso: node src/cli.js
 */

import { runInteractiveSession } from './session.js';

const exitCode = await runInteractiveSession();
process.exitCode = exitCode;
