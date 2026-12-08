#!/usr/bin/env node
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

import { createCommandProcessor } from './cli/processor.js';
import { runSession } from './cli/session.js';
import { createTerminalIo } from './cli/terminal-io.js';

/**
 * Ponto de entrada da aplicação: compõe o loop de sessão com o terminal real e
 * garante a libertação dos recursos (readline fechado) no fim da sessão.
 *
 * @param {{ io?: import('./cli/session.js').SessionIo, processor?: import('./cli/session.js').CommandProcessor }} [deps]
 * @returns {Promise<import('./cli/session.js').SessionResult>}
 */
export async function main(deps = {}) {
  const ownsIo = deps.io === undefined;
  const io = deps.io ?? createTerminalIo();
  const processor = deps.processor ?? createCommandProcessor();

  try {
    return await runSession({ io, processor });
  } finally {
    if (ownsIo && typeof io.close === 'function') {
      io.close();
    }
  }
}

const entryPoint = process.argv[1] ? resolve(process.argv[1]) : '';
const isMainModule = entryPoint === fileURLToPath(import.meta.url);

if (isMainModule) {
  try {
    const result = await main();
    process.exitCode = result.exitCode;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    process.stderr.write(`Erro fatal: ${detail}\n`);
    process.exitCode = 1;
  }
}
