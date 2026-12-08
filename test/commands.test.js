import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { COMMAND_TYPES, EXIT_COMMANDS, HELP_COMMANDS, normalizeInput, parseCommand } from '../src/cli/commands.js';

describe('normalizeInput', () => {
  it('remove espaços em redor e devolve string vazia para entradas não textuais', () => {
    assert.equal(normalizeInput('  soma 2 3  '), 'soma 2 3');
    assert.equal(normalizeInput(undefined), '');
    assert.equal(normalizeInput(null), '');
    assert.equal(normalizeInput('   '), '');
  });
});

describe('parseCommand', () => {
  it('classifica entrada vazia ou só com espaços como "empty"', () => {
    assert.equal(parseCommand('').type, COMMAND_TYPES.EMPTY);
    assert.equal(parseCommand('   \t ').type, COMMAND_TYPES.EMPTY);
  });

  it('reconhece todos os comandos de encerramento, sem distinguir maiúsculas', () => {
    for (const command of EXIT_COMMANDS) {
      assert.equal(parseCommand(command).type, COMMAND_TYPES.EXIT);
      assert.equal(parseCommand(`  ${command.toUpperCase()}  `).type, COMMAND_TYPES.EXIT);
    }
  });

  it('reconhece os comandos de ajuda', () => {
    for (const command of HELP_COMMANDS) {
      assert.equal(parseCommand(command).type, COMMAND_TYPES.HELP);
    }
  });

  it('trata qualquer outro texto como cálculo, preservando a operação e os operandos', () => {
    const command = parseCommand('  SOMA   2   3 ');

    assert.equal(command.type, COMMAND_TYPES.CALCULATION);
    assert.equal(command.name, 'soma');
    assert.deepEqual(command.args, ['2', '3']);
  });
});
