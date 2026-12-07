import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseCommand } from '../src/cli/commands.js';

describe('parseCommand', () => {
  it('reconhece o comando de histórico', () => {
    assert.deepEqual(parseCommand('history'), { type: 'history' });
    assert.deepEqual(parseCommand('  history  '), { type: 'history' });
  });

  it('reconhece o comando de histórico sem distinguir maiúsculas/minúsculas', () => {
    assert.deepEqual(parseCommand('HISTORY'), { type: 'history' });
    assert.deepEqual(parseCommand('History'), { type: 'history' });
  });

  it('reconhece a consulta de uma posição do histórico', () => {
    assert.deepEqual(parseCommand('history 3'), { type: 'historyEntry', position: 3 });
  });

  it('sinaliza posições inválidas', () => {
    assert.deepEqual(parseCommand('history abc'), { type: 'invalidHistoryEntry', argument: 'abc' });
    assert.deepEqual(parseCommand('history -1'), { type: 'invalidHistoryEntry', argument: '-1' });
    assert.deepEqual(parseCommand('history 1.5'), { type: 'invalidHistoryEntry', argument: '1.5' });
    assert.deepEqual(parseCommand('history 1 2'), { type: 'invalidHistoryEntry', argument: '1 2' });
  });

  it('interpreta como cálculo o que não é comando', () => {
    assert.deepEqual(parseCommand('2 + 2'), { type: 'calculation', expression: '2 + 2' });
    assert.deepEqual(parseCommand('  (2 + 3) * 4 '), { type: 'calculation', expression: '(2 + 3) * 4' });
    assert.deepEqual(parseCommand('history+1'), { type: 'calculation', expression: 'history+1' });
  });

  it('reconhece entrada vazia, ajuda e saída', () => {
    assert.deepEqual(parseCommand(''), { type: 'empty' });
    assert.deepEqual(parseCommand('   '), { type: 'empty' });
    assert.deepEqual(parseCommand('help'), { type: 'help' });
    assert.deepEqual(parseCommand('QUIT'), { type: 'quit' });
    assert.deepEqual(parseCommand('exit'), { type: 'quit' });
  });
});
