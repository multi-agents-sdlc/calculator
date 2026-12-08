import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseCommand, parseOperand } from '../src/cli/parser.js';

describe('parser de comandos', () => {
  it('interpreta comandos de cálculo com operandos válidos', () => {
    assert.deepEqual(parseCommand('soma 2 3'), {
      type: 'calculate',
      operation: 'soma',
      operands: [2, 3],
      raw: 'soma 2 3',
    });

    assert.deepEqual(parseCommand('  divisao   -7.5   2.5  '), {
      type: 'calculate',
      operation: 'divisao',
      operands: [-7.5, 2.5],
      raw: 'divisao   -7.5   2.5',
    });
  });

  it('aceita aliases de operação', () => {
    const cases = [
      ['add 1 2', 'soma'],
      ['+ 1 2', 'soma'],
      ['sub 1 2', 'subtracao'],
      ['- 1 2', 'subtracao'],
      ['mult 1 2', 'multiplicacao'],
      ['* 1 2', 'multiplicacao'],
      ['div 1 2', 'divisao'],
      ['/ 1 2', 'divisao'],
      ['SOMA 1 2', 'soma'],
    ];

    for (const [line, operation] of cases) {
      const parsed = parseCommand(line);
      assert.equal(parsed.type, 'calculate', `linha: ${line}`);
      assert.equal(parsed.operation, operation, `linha: ${line}`);
    }
  });

  it('reconhece o comando de encerramento e os seus aliases', () => {
    for (const line of ['sair', 'exit', 'quit', 'q', 'SAIR', '  exit  ']) {
      assert.equal(parseCommand(line).type, 'exit', `linha: ${line}`);
    }
  });

  it('reconhece o comando de ajuda e os seus aliases', () => {
    for (const line of ['ajuda', 'help', '?', 'h', 'AJUDA']) {
      assert.equal(parseCommand(line).type, 'help', `linha: ${line}`);
    }
  });

  it('classifica entradas vazias ou só com espaços', () => {
    for (const line of ['', '   ', '\t', '  \t  ']) {
      assert.equal(parseCommand(line).type, 'empty', `linha: ${JSON.stringify(line)}`);
    }

    assert.equal(parseCommand(undefined).type, 'empty');
    assert.equal(parseCommand(null).type, 'empty');
  });

  it('sinaliza comando desconhecido', () => {
    const parsed = parseCommand('xpto 1 2');
    assert.equal(parsed.type, 'invalid');
    assert.equal(parsed.reason, 'unknown_command');
    assert.equal(parsed.command, 'xpto');
  });

  it('sinaliza número de operandos inválido', () => {
    const zero = parseCommand('soma');
    assert.equal(zero.type, 'invalid');
    assert.equal(zero.reason, 'invalid_arity');
    assert.equal(zero.expected, 2);
    assert.equal(zero.received, 0);

    const excess = parseCommand('soma 1 2 3');
    assert.equal(excess.type, 'invalid');
    assert.equal(excess.reason, 'invalid_arity');
    assert.equal(excess.received, 3);
  });

  it('sinaliza operandos inválidos', () => {
    for (const line of ['soma abc 1', 'soma 1 abc', 'divisao 1,5 3', 'soma 0x10 1', 'soma 1 Infinity']) {
      const parsed = parseCommand(line);
      assert.equal(parsed.type, 'invalid', `linha: ${line}`);
      assert.equal(parsed.reason, 'invalid_operand', `linha: ${line}`);
    }
  });

  it('converte apenas notação decimal explícita', () => {
    assert.equal(parseOperand('12'), 12);
    assert.equal(parseOperand('-3.5'), -3.5);
    assert.equal(parseOperand('+2'), 2);
    assert.equal(parseOperand('.5'), 0.5);
    assert.equal(parseOperand('1e3'), 1000);

    for (const token of ['', ' ', 'abc', '1,5', '0x10', 'Infinity', 'NaN', '1 2']) {
      assert.equal(parseOperand(token), null, `token: ${JSON.stringify(token)}`);
    }
  });
});
