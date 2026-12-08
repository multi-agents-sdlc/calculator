#!/usr/bin/env node
/**
 * Ponto de entrada da calculadora de terminal.
 *
 * Liga o stdin ao loop da sessão e garante que o processo liberta o input
 * (readline) antes de terminar, sem deixar recursos pendentes.
 */

import process from 'node:process';
import { createInterface } from 'node:readline';

import { runSession } from './session.js';

const UNEXPECTED_FAILURE = 1;

async function main(): Promise<number> {
  const readline = createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: Boolean(process.stdin.isTTY),
  });

  try {
    return await runSession(readline, (chunk) => {
      process.stdout.write(`${chunk}\n`);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Erro inesperado: ${message}\n`);
    return UNEXPECTED_FAILURE;
  } finally {
    readline.close();
  }
}

process.exitCode = await main();
