#!/usr/bin/env node
/**
 * Verificação estática leve (equivalente a "typecheck" neste projeto JS).
 *
 * Importa todos os módulos para garantir que o grafo de dependências resolve,
 * não tem ciclos problemáticos e expõe os símbolos esperados pela suite de
 * testes. Zero dependências externas.
 */
const moduleChecks = [
  ['../src/domain/errors.js', ['ErrorCode', 'CalculatorError']],
  ['../src/domain/result.js', ['ok', 'fail', 'isOk']],
  ['../src/domain/operations.js', ['add', 'subtract', 'multiply', 'divide', 'evaluate', 'KNOWN_OPERATORS']],
  ['../src/domain/number-format.js', ['formatNumber']],
  ['../src/domain/error-messages.js', ['toUserMessage', 'INPUT_FORMAT']],
  ['../src/parser/expression-parser.js', ['parseExpression', 'parseOperand']],
  [
    '../src/console/calculator-session.js',
    ['createSession', 'EXIT_COMMAND', 'EXIT_CODE', 'SessionAction'],
  ],
  ['../src/console/console-app.js', ['runConsole']],
];

let failures = 0;

for (const [path, expectedExports] of moduleChecks) {
  try {
    const module = await import(new URL(path, import.meta.url));
    const missing = expectedExports.filter((name) => module[name] === undefined);
    if (missing.length > 0) {
      failures += 1;
      console.error(`✗ ${path}: exports em falta -> ${missing.join(', ')}`);
    } else {
      console.log(`✓ ${path}`);
    }
  } catch (error) {
    failures += 1;
    console.error(`✗ ${path}: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failures > 0) {
  console.error(`\n${failures} módulo(s) com problemas.`);
  process.exitCode = 1;
} else {
  console.log('\nTodos os módulos carregam e expõem a API esperada.');
}
