import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseInput } from '../src/calculator/commands.js';

describe('parseInput', () => {
  it('reconhece o comando de histórico sem posição', () => {
    assert.deepEqual(parseInput('history'), { type: 'history', position: null });
    assert.deepEqual(parseInput('  history  '), { type: 'history', position: null });
  });

  it('reconhece o comando de histórico com posição', () => {
    assert.deepEqual(parseInput('history 3'), { type: 'history', position: 3 });
    assert.deepEqual(parseInput('history   12'), { type: 'history', position: 12 });
  });

  it('compara o nome do comando sem distinção de maiúsculas/minúsculas', () => {
    assert.deepEqual(parseInput('HISTORY'), { type: 'history', position: null });
    assert.deepEqual(parseInput('History 2'), { type: 'history', position: 2 });
  });

  it('marca como inválido o comando com argumento não numérico', () => {
    assert.deepEqual(parseInput('history abc'), { type: 'invalid-history-command' });
    assert.deepEqual(parseInput('history 1 2'), { type: 'invalid-history-command' });
  });

  it('trata o resto como expressão, incluindo palavras que apenas começam por "history"', () => {
    assert.deepEqual(parseInput('1 + 2'), { type: 'expression', expression: '1 + 2' });
    assert.deepEqual(parseInput('historycal'), {
      type: 'expression',
      expression: 'historycal',
    });
  });

  it('reconhece os comandos de saída', () => {
    assert.deepEqual(parseInput('exit'), { type: 'exit' });
    assert.deepEqual(parseInput('QUIT'), { type: 'exit' });
  });
});
