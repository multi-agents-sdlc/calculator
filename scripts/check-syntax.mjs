/**
 * Verificação de sintaxe dos módulos do projeto (equivalente a typecheck numa
 * base sem TypeScript). Corre `node --check` em cada ficheiro .js/.mjs.
 */

import { execFileSync } from 'node:child_process';
import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const targets = ['src', 'scripts', 'tests'];

function collect(dir) {
  const files = [];

  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);

    if (statSync(full).isDirectory()) {
      files.push(...collect(full));
    } else if (entry.endsWith('.js') || entry.endsWith('.mjs')) {
      files.push(full);
    }
  }

  return files;
}

let failures = 0;

for (const target of targets) {
  for (const file of collect(join(root, target))) {
    try {
      execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
      console.log(`ok    ${relative(root, file)}`);
    } catch (error) {
      failures += 1;
      console.error(`erro  ${relative(root, file)}`);
      console.error(error.stderr ? error.stderr.toString() : String(error));
    }
  }
}

if (failures > 0) {
  console.error(`\n${failures} ficheiro(s) com erro de sintaxe.`);
  process.exitCode = 1;
} else {
  console.log('\nSintaxe válida em todos os ficheiros.');
}
