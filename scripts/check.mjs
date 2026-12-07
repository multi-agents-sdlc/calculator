/**
 * Verificação estática leve, sem dependências: importa todos os módulos de
 * `src/` para garantir que compilam e carregam sem erros de sintaxe/referência.
 */

import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const sourceDir = join(process.cwd(), 'src');
const files = (await readdir(sourceDir)).filter((file) => file.endsWith('.js')).sort();

if (files.length === 0) {
  console.error('Nenhum módulo encontrado em src/.');
  process.exit(1);
}

let failures = 0;

for (const file of files) {
  try {
    await import(pathToFileURL(join(sourceDir, file)).href);
    console.log(`ok  src/${file}`);
  } catch (error) {
    failures += 1;
    console.error(`erro src/${file}: ${error.message}`);
  }
}

if (failures > 0) {
  process.exitCode = 1;
} else {
  console.log(`${files.length} módulos verificados.`);
}
