/**
 * "Typecheck" equivalente para um projeto JavaScript sem dependências:
 * importa dinamicamente todos os módulos e valida as exportações esperadas.
 *
 * Apanha erros de sintaxe, imports quebrados e exportações em falta sem
 * necessitar de `node_modules`.
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import process from 'node:process';

const root = fileURLToPath(new URL('..', import.meta.url));

const EXPECTED_EXPORTS = {
  'src/errors.js': ['CalculatorError'],
  'src/operations.js': ['OPERATIONS', 'buildOperationIndex', 'findOperation'],
  'src/calculator.js': ['evaluate', 'formatNumber'],
  'src/parser.js': ['HELP_COMMANDS', 'EXIT_COMMANDS', 'parseNumber', 'parseInput'],
  'src/menu.js': ['listMenuCommands', 'formatMenu'],
  'src/session.js': ['FAREWELL_MESSAGE', 'EMPTY_INPUT_MESSAGE', 'createSession'],
  'src/cli.js': ['startCli'],
};

let failures = 0;

for (const [file, expected] of Object.entries(EXPECTED_EXPORTS)) {
  const url = pathToFileURL(resolve(root, file)).href;
  try {
    const module = await import(url);
    for (const name of expected) {
      if (!(name in module)) {
        failures += 1;
        process.stderr.write(`${file}: exportação em falta "${name}"\n`);
      }
    }
  } catch (error) {
    failures += 1;
    process.stderr.write(`${file}: ${error.message}\n`);
  }
}

if (failures > 0) {
  process.stderr.write(`typecheck falhou com ${failures} problema(s).\n`);
  process.exitCode = 1;
} else {
  process.stdout.write('typecheck OK\n');
}
