import test from 'node:test';
import assert from 'node:assert/strict';

import { OPERATIONS } from '../src/operations.js';
import {
  EXAMPLE_LINE,
  NUMBERS_LINE,
  SESSION_COMMANDS_TITLE,
  SYNTAX_LINE,
  formatMenu,
  listMenuCommands,
} from '../src/menu.js';
import { EXIT_COMMANDS, HELP_COMMANDS, parseInput } from '../src/parser.js';

const operationLines = (menu) => menu.split('\n').filter((line) => /^\s{2}\S+ <a> <b>/.test(line));

test('o menu lista todas as operações registadas com sintaxe e descrição', () => {
  const menu = formatMenu();

  for (const operation of OPERATIONS) {
    assert.ok(
      menu.includes(`${operation.name} ${operation.syntax}`),
      `operação "${operation.name}" em falta no menu`,
    );
    assert.ok(
      menu.includes(operation.description),
      `descrição de "${operation.name}" em falta no menu`,
    );
    for (const alias of operation.aliases) {
      assert.ok(
        menu.includes(alias),
        `alias "${alias}" de "${operation.name}" não é mostrado no menu`,
      );
    }
  }
});

test('o menu apresenta a sintaxe esperada e o exemplo', () => {
  const menu = formatMenu();

  assert.ok(menu.includes(SYNTAX_LINE));
  assert.ok(menu.includes(EXAMPLE_LINE));
  assert.ok(menu.includes(NUMBERS_LINE));
  assert.ok(menu.includes('Operações disponíveis:'));
});

test('o menu indica o comando de ajuda e o comando de encerramento', () => {
  const menu = formatMenu();

  assert.ok(menu.includes(SESSION_COMMANDS_TITLE));
  assert.ok(menu.includes(HELP_COMMANDS.join(', ')));
  assert.ok(menu.includes(EXIT_COMMANDS.join(', ')));
  assert.ok(menu.includes('encerra a aplicação'));
});

test('cada operação listada é efetivamente suportada (sem entradas fictícias)', () => {
  const menu = formatMenu();
  const listed = operationLines(menu).map((line) => line.trim().split(/\s+/)[0]);

  assert.deepEqual(listed, listMenuCommands());
  assert.equal(listed.length, OPERATIONS.length);

  for (const command of listed) {
    const parsed = parseInput(`${command} 2 3`);
    assert.equal(parsed.type, 'operation', `menu anuncia "${command}" mas o parser não a resolve`);
    assert.equal(parsed.operation.name, command);
    assert.ok(OPERATIONS.some((operation) => operation.name === command));
  }
});

test('o menu não anuncia comandos fora do registo de operações', () => {
  const menu = formatMenu();
  const listed = operationLines(menu).map((line) => line.trim().split(/\s+/)[0]);
  const known = new Set(OPERATIONS.map((operation) => operation.name));

  for (const command of listed) {
    assert.ok(known.has(command), `"${command}" não existe no registo de operações`);
  }
});

test('formatMenu é determinístico e termina sem linha vazia final', () => {
  const first = formatMenu();
  const second = formatMenu();

  assert.equal(first, second);
  assert.ok(!first.endsWith('\n'));
});
