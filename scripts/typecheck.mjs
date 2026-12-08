/**
 * Verificação estática ligeira, sem dependências externas:
 * valida a sintaxe de todos os módulos e resolve todos os `import` relativos.
 *
 * Executada por `npm run typecheck`.
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const ROOT = resolve(process.cwd());
const TARGET_DIRS = ['src', 'test', 'scripts'];

/** @param {string} dir @returns {string[]} */
function collectJsFiles(dir) {
  if (!existsSync(dir)) return [];

  return readdirSync(dir).flatMap((entry) => {
    const fullPath = join(dir, entry);
    if (statSync(fullPath).isDirectory()) return collectJsFiles(fullPath);
    return fullPath.endsWith('.js') || fullPath.endsWith('.mjs') ? [fullPath] : [];
  });
}

const files = TARGET_DIRS.flatMap((dir) => collectJsFiles(join(ROOT, dir)));
const failures = [];

for (const file of files) {
  const relative = file.slice(ROOT.length + 1);

  const syntax = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (syntax.status !== 0) {
    failures.push(`${relative}: ${syntax.stderr.trim() || 'erro de sintaxe'}`);
    continue;
  }

  if (!/\.(js|mjs)$/.test(file)) continue;

  const source = readFileSync(file, 'utf8');
  const importPattern = /from\s+['"](\.[^'"]+)['"]/g;
  for (const match of source.matchAll(importPattern)) {
    const imported = resolve(dirname(file), match[1]);
    const candidates = [imported, `${imported}.js`, `${imported}.mjs`, join(imported, 'index.js')];
    if (!candidates.some((candidate) => existsSync(candidate))) {
      failures.push(`${relative}: import não resolvido -> ${match[1]}`);
    }
  }
}

if (failures.length > 0) {
  console.error(`typecheck: ${failures.length} problema(s) encontrado(s)`);
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`typecheck: ${files.length} ficheiro(s) verificados, sem problemas`);
}
