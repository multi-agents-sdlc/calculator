/**
 * Verificação leve de integridade dos módulos (substitui o typecheck numa base
 * sem dependências): importa todos os pontos de entrada e confirma os contratos
 * exportados que a CLI e os testes consomem.
 */
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const sourceRoot = join(root, 'src');

function collectModules(directory) {
  const modules = [];
  for (const entry of readdirSync(directory)) {
    const full = join(directory, entry);
    if (statSync(full).isDirectory()) {
      modules.push(...collectModules(full));
    } else if (entry.endsWith('.js')) {
      modules.push(full);
    }
  }
  return modules;
}

const modules = collectModules(sourceRoot);
assert.ok(modules.length > 0, 'nenhum módulo encontrado em src/');

for (const file of modules) {
  const namespace = await import(pathToFileURL(file).href);
  assert.ok(
    Object.keys(namespace).length > 0 || file.endsWith('index.js'),
    `módulo sem exports: ${file}`
  );
}

const { createCalculatorSession } = await import(
  pathToFileURL(join(sourceRoot, 'application/calculator-session.js')).href
);
const { createInMemoryHistoryRepository } = await import(
  pathToFileURL(join(sourceRoot, 'application/history-repository.js')).href
);
const { runHistoryCommand, EMPTY_HISTORY_MESSAGE } = await import(
  pathToFileURL(join(sourceRoot, 'application/history-command.js')).href
);
const { evaluateExpression } = await import(
  pathToFileURL(join(sourceRoot, 'domain/evaluator.js')).href
);

assert.equal(typeof createCalculatorSession, 'function');
assert.equal(typeof createInMemoryHistoryRepository, 'function');
assert.equal(typeof runHistoryCommand, 'function');
assert.equal(typeof evaluateExpression, 'function');
assert.equal(evaluateExpression('2+3'), '5');
assert.deepEqual(runHistoryCommand(createInMemoryHistoryRepository()), {
  output: [EMPTY_HISTORY_MESSAGE],
  exitCode: 0
});

process.stdout.write(`ok: ${modules.length} módulos verificados\n`);
