#!/usr/bin/env node
/**
 * Verificação estática possível sem toolchain de TypeScript: garante que todos
 * os módulos do pacote são carregados (parsing + resolução de imports) e que a
 * superfície pública esperada está exportada.
 */

import assert from 'node:assert/strict';

const modules = await Promise.all([
  import('../src/index.js'),
  import('../src/cli.js'),
  import('../src/calculator/commands.js'),
  import('../src/calculator/evaluator.js'),
  import('../src/calculator/format.js'),
  import('../src/calculator/history.js'),
  import('../src/calculator/historyReport.js'),
  import('../src/calculator/session.js'),
]);

const [publicApi] = modules;

for (const name of [
  'CalculationError',
  'evaluateExpression',
  'formatResult',
  'SessionHistory',
  'parseInput',
  'HISTORY_COMMAND_NAME',
  'DEFAULT_HISTORY_LIMIT',
  'EMPTY_HISTORY_MESSAGE',
  'INVALID_HISTORY_COMMAND_MESSAGE',
  'buildHistoryEntryLookup',
  'buildHistoryLines',
  'formatHistoryEntry',
  'CalculatorSession',
]) {
  assert.ok(name in publicApi, `Export público em falta: ${name}`);
}

assert.equal(typeof modules[1].runCli, 'function', 'runCli deve ser exportado pelo CLI');

process.stdout.write('typecheck: módulos carregados e API pública verificada.\n');
