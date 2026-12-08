#!/usr/bin/env node
/**
 * Verificação estática leve do código-fonte (equivalente ao typecheck do projecto).
 *
 * O repositório não tem toolchain de compilação; este script garante que todos os
 * módulos de `src/` são carregados sem erros de sintaxe nem imports quebrados.
 */

import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, 'src');

/**
 * @param {string} directory
 * @returns {Promise<string[]>}
 */
async function collectModules(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  /** @type {string[]} */
  const modules = [];

  for (const entry of entries) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      modules.push(...(await collectModules(fullPath)));
      continue;
    }

    if (entry.isFile() && fullPath.endsWith('.js')) {
      modules.push(fullPath);
    }
  }

  return modules.sort();
}

const modules = await collectModules(SOURCE_DIR);
/** @type {string[]} */
const problems = [];

for (const modulePath of modules) {
  try {
    await import(pathToFileURL(modulePath).href);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    problems.push(`${path.relative(ROOT, modulePath)}: ${message}`);
  }
}

if (problems.length > 0) {
  console.error('Falha ao carregar módulos:');
  for (const problem of problems) {
    console.error(`  - ${problem}`);
  }
  process.exitCode = 1;
} else {
  console.log(`OK: ${modules.length} módulos carregados sem erros.`);
}
