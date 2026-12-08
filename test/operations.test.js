import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  COMMANDS,
  EXIT_COMMAND,
  HELP_COMMAND,
  OPERATIONS,
  buildHelpLines,
  buildMenuLines,
  resolveCommand,
} from '../src/operations.js';

test('catálogo tem operações numeradas de forma contínua e sem repetições', () => {
  const ids = OPERATIONS.map((operation) => operation.id);

  assert.deepEqual(ids, ids.map((_, index) => index + 1));
  assert.equal(new Set(OPERATIONS.map((operation) => operation.name)).size, OPERATIONS.length);

  for (const operation of OPERATIONS) {
    assert.ok(operation.label.length > 0);
    assert.ok(operation.description.length > 0);
    assert.ok(operation.syntax.length > 0);
    assert.ok(operation.operandLabels.length > 0);
    assert.equal(typeof operation.apply, 'function');
    assert.equal(typeof operation.render, 'function');
  }
});

test('resolveCommand reconhece ajuda, saída e operações válidas', () => {
  assert.equal(resolveCommand('ajuda').type, 'help');
  assert.equal(resolveCommand(' h ').type, 'help');
  assert.equal(resolveCommand('?').type, 'help');
  assert.equal(resolveCommand('sair').type, 'exit');
  assert.equal(resolveCommand('Q').type, 'exit');
  assert.equal(resolveCommand('0').type, 'exit');

  const sum = resolveCommand('1');
  assert.equal(sum.type, 'operation');
  assert.equal(sum.operation.name, 'soma');
});

test('resolveCommand distingue entrada vazia, número inexistente e opção inválida', () => {
  assert.deepEqual(resolveCommand('   '), { type: 'invalid', reason: 'empty', input: '' });

  const unknownNumber = resolveCommand('99');
  assert.equal(unknownNumber.type, 'invalid');
  assert.equal(unknownNumber.reason, 'unknown-number');

  const unknownOption = resolveCommand('xpto');
  assert.equal(unknownOption.type, 'invalid');
  assert.equal(unknownOption.reason, 'unknown-option');
});

test('menu lista todas as operações numeradas e os comandos de ajuda e saída', () => {
  const menu = buildMenuLines().join('\n');

  for (const operation of OPERATIONS) {
    assert.ok(menu.includes(`${operation.id} - ${operation.label}`), `menu sem a operação ${operation.id}`);
  }

  assert.ok(menu.includes(`"${HELP_COMMAND.name}"`));
  assert.ok(menu.includes(`"${EXIT_COMMAND.name}"`));
});

test('ajuda lista operações com número e descrição e termina com os comandos', () => {
  const lines = buildHelpLines();
  const help = lines.join('\n');

  for (const operation of OPERATIONS) {
    assert.ok(
      lines.includes(`  ${operation.id} - ${operation.label}: ${operation.description} (${operation.syntax})`),
      `ajuda sem a operação ${operation.id}`,
    );
  }

  for (const command of COMMANDS) {
    assert.ok(
      lines.includes(`  ${command.name} (${command.aliases.join(', ')}) - ${command.description}`),
      `ajuda sem o comando ${command.name}`,
    );
  }

  assert.ok(help.includes(`"${HELP_COMMAND.name}"`));
  assert.ok(help.includes(`"${EXIT_COMMAND.name}"`));
});
