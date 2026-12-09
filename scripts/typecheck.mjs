#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Verificação estática mínima, sem dependências externas.
 *
 * O projeto é JavaScript puro (sem passo de build), por isso a "verificação de
 * tipos" disponível offline é a análise de sintaxe do próprio Node (`--check`)
 * sobre todos os ficheiros de código. Falha com código 1 ao primeiro erro.
 */

const ROOT = process.cwd();
const TARGETS = ['src', 'tests', 'scripts'];
const EXTENSIONS = new Set(['.js', '.mjs']);

/**
 * @param {string} directory
 * @returns {string[]}
 */
function collectFiles(directory) {
  /** @type {string[]} */
  const files = [];
  for (const entry of readdirSync(directory)) {
    const absolute = join(directory, entry);
    if (statSync(absolute).isDirectory()) {
      files.push(...collectFiles(absolute));
      continue;
    }
    const dot = entry.lastIndexOf('.');
    if (dot > 0 && EXTENSIONS.has(entry.slice(dot))) {
      files.push(absolute);
    }
  }
  return files;
}

const files = TARGETS.flatMap((target) => {
  const absolute = join(ROOT, target);
  try {
    return statSync(absolute).isDirectory() ? collectFiles(absolute) : [];
  } catch {
    return [];
  }
}).sort();

let failures = 0;

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], {
    encoding: 'utf8',
  });
  if (result.status !== 0) {
    failures += 1;
    process.stderr.write(`${relative(ROOT, file)}: falha de sintaxe\n`);
    process.stderr.write(result.stderr ?? '');
  }
}

if (failures > 0) {
  process.stderr.write(`\n${failures} ficheiro(s) com erros.\n`);
  process.exitCode = 1;
} else {
  process.stdout.write(`Sintaxe verificada em ${files.length} ficheiro(s).\n`);
}
