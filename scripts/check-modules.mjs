#!/usr/bin/env node
/**
 * Verificação de tipos/contratos disponível sem toolchain TypeScript.
 *
 * O repositório não tem (ainda) um `tsc` instalado, por isso este script faz a
 * verificação que consegue ser feita offline:
 *   1. sintaxe de todos os módulos de `src/`;
 *   2. carregamento (import) de cada módulo, apanhando imports quebrados;
 *   3. presença dos exports públicos esperados em `src/index.js`.
 *
 * Sai com código 1 se algum passo falhar.
 */
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const SRC_DIR = new URL('../src/', import.meta.url);

const EXPECTED_EXPORTS = [
  'DomainError',
  'NotFoundError',
  'ValidationError',
  'HISTORY_LIMITS',
  'compareEntries',
  'createHistoryEntry',
  'CalculationHistoryService',
  'InMemoryHistoryRepository',
];

const failures = [];

const entries = await readdir(SRC_DIR, { recursive: true, withFileTypes: true });
const files = entries
  .filter((entry) => entry.isFile() && entry.name.endsWith('.js'))
  .map((entry) => join(entry.parentPath ?? entry.path, entry.name))
  .sort();

for (const file of files) {
  const url = pathToFileURL(file).href;

  try {
    await import(url);
  } catch (error) {
    failures.push(`${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

try {
  const publicApi = await import(new URL('index.js', SRC_DIR).href);
  const missing = EXPECTED_EXPORTS.filter((name) => !(name in publicApi));

  if (missing.length > 0) {
    failures.push(`src/index.js: exports em falta -> ${missing.join(', ')}`);
  }
} catch (error) {
  failures.push(`src/index.js: ${error instanceof Error ? error.message : String(error)}`);
}

if (failures.length > 0) {
  console.error(`typecheck falhou (${failures.length} problema(s)):`);
  for (const failure of failures) {
    console.error(` - ${failure}`);
  }
  process.exit(1);
}

console.log(`typecheck OK: ${files.length} módulo(s) verificados em src/.`);
