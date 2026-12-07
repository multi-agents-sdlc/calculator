#!/usr/bin/env node
/**
 * Linter mínimo sem dependências: valida a sintaxe de todos os módulos .js do
 * projeto com `node --check`. Falha com código 1 ao primeiro erro.
 */
import { readdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const targets = ['src', 'test', 'public', 'scripts'];

/** @param {string} directory @returns {Promise<string[]>} */
async function collectJavaScript(directory) {
  /** @type {string[]} */
  const files = [];
  const entries = await readdir(directory, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await collectJavaScript(entryPath)));
      continue;
    }

    if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(entryPath);
    }
  }

  return files;
}

/** @type {string[]} */
const files = [];

for (const target of targets) {
  try {
    files.push(...(await collectJavaScript(join(projectRoot, target))));
  } catch (error) {
    if (/** @type {NodeJS.ErrnoException} */ (error).code !== 'ENOENT') {
      throw error;
    }
  }
}

let failures = 0;

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });

  if (result.status !== 0) {
    failures += 1;
    console.error(`✖ ${file}\n${result.stderr}`);
  }
}

if (failures > 0) {
  console.error(`\n${failures} ficheiro(s) com erros de sintaxe.`);
  process.exit(1);
}

console.log(`✔ Sintaxe validada em ${files.length} ficheiro(s).`);
