import { describe, expect, it } from 'vitest';

import { parseCommand } from '../src/cli/parseCommand.js';

describe('parseCommand', () => {
  it('detecta entrada vazia ou só com espaços', () => {
    expect(parseCommand('')).toMatchObject({ kind: 'error', error: { code: 'EMPTY_INPUT' } });
    expect(parseCommand('   \t  ')).toMatchObject({
      kind: 'error',
      error: { code: 'EMPTY_INPUT' },
    });
  });

  it('reconhece os comandos de encerramento', () => {
    for (const input of ['sair', 'exit', 'quit', 'SAIR']) {
      expect(parseCommand(input)).toEqual({ kind: 'exit' });
    }
  });

  it('reconhece os comandos de ajuda', () => {
    for (const input of ['ajuda', 'help', '?', 'menu']) {
      expect(parseCommand(input)).toEqual({ kind: 'help' });
    }
  });

  it('interpreta operações com dois operandos', () => {
    expect(parseCommand('soma 2 3')).toMatchObject({
      kind: 'calculate',
      operation: 'add',
      operands: [2, 3],
    });
    expect(parseCommand('subtração 7 2')).toMatchObject({
      kind: 'calculate',
      operation: 'subtract',
      operands: [7, 2],
    });
    expect(parseCommand('  multiplicacao   4   2.5 ')).toMatchObject({
      kind: 'calculate',
      operation: 'multiply',
      operands: [4, 2.5],
    });
    expect(parseCommand('divisao 10 4')).toMatchObject({
      kind: 'calculate',
      operation: 'divide',
      operands: [10, 4],
    });
  });

  it('aceita aliases, símbolos, sinais e vírgula decimal', () => {
    expect(parseCommand('add 1 2')).toMatchObject({ kind: 'calculate', operation: 'add' });
    expect(parseCommand('+ 1 -2')).toMatchObject({
      kind: 'calculate',
      operation: 'add',
      operands: [1, -2],
    });
    expect(parseCommand('* 1.5 2')).toMatchObject({
      kind: 'calculate',
      operation: 'multiply',
      operands: [1.5, 2],
    });
    expect(parseCommand('soma 2,5 0,5')).toMatchObject({
      kind: 'calculate',
      operation: 'add',
      operands: [2.5, 0.5],
    });
  });

  it('classifica comando desconhecido', () => {
    expect(parseCommand('potencia 2 3')).toEqual({
      kind: 'error',
      error: { code: 'UNKNOWN_COMMAND', token: 'potencia' },
    });
  });

  it('classifica operandos em falta', () => {
    expect(parseCommand('soma 2')).toEqual({
      kind: 'error',
      error: { code: 'MISSING_ARGUMENTS', operation: 'add' },
    });
    expect(parseCommand('soma')).toMatchObject({
      kind: 'error',
      error: { code: 'MISSING_ARGUMENTS' },
    });
  });

  it('classifica operandos a mais', () => {
    expect(parseCommand('soma 1 2 3')).toEqual({
      kind: 'error',
      error: { code: 'TOO_MANY_ARGUMENTS', operation: 'add', token: '3' },
    });
  });

  it('classifica operandos inválidos', () => {
    expect(parseCommand('soma 2 abc')).toEqual({
      kind: 'error',
      error: { code: 'INVALID_OPERAND', operation: 'add', token: 'abc' },
    });
    expect(parseCommand('soma 2 1e5')).toMatchObject({
      kind: 'error',
      error: { code: 'INVALID_OPERAND', token: '1e5' },
    });
    expect(parseCommand('soma 2,3,4 1')).toMatchObject({
      kind: 'error',
      error: { code: 'INVALID_OPERAND' },
    });
  });
});
