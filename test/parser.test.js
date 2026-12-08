import test from 'node:test';
import assert from 'node:assert/strict';

import { EXIT_COMMANDS, HELP_COMMANDS, parseInput, parseNumber } from '../src/parser.js';

test('linha vazia ou apenas espaços é classificada como empty', () => {
  for (const input of ['', '   ', '\t', '\n', '  \t  ']) {
    assert.equal(parseInput(input).type, 'empty', `input ${JSON.stringify(input)}`);
  }
});

test('entrada não textual é tratada como empty sem lançar', () => {
  assert.equal(parseInput(undefined).type, 'empty');
  assert.equal(parseInput(null).type, 'empty');
  assert.equal(parseInput(42).type, 'empty');
});

test('comandos de ajuda reimprimem o menu', () => {
  for (const command of HELP_COMMANDS) {
    assert.equal(parseInput(command).type, 'help', command);
    assert.equal(parseInput(`  ${command.toUpperCase()}  `).type, 'help', command);
  }
});

test('comandos de encerramento são reconhecidos', () => {
  for (const command of EXIT_COMMANDS) {
    assert.equal(parseInput(command).type, 'exit', command);
    assert.equal(parseInput(` ${command.toUpperCase()} `).type, 'exit', command);
  }
});

test('comando de ajuda ou encerramento com argumentos é inválido', () => {
  for (const command of [...HELP_COMMANDS, ...EXIT_COMMANDS]) {
    const parsed = parseInput(`${command} 1`);
    assert.equal(parsed.type, 'invalid', command);
    assert.match(parsed.reason, /não aceita argumentos/);
  }
});

test('operação válida devolve operandos convertidos', () => {
  const parsed = parseInput('soma 2 3');

  assert.equal(parsed.type, 'operation');
  assert.equal(parsed.operation.id, 'addition');
  assert.deepEqual(parsed.operands, [2, 3]);
});

test('aliases e símbolos resolvem para a mesma operação', () => {
  for (const input of ['soma 2 3', 'somar 2 3', 'add 2 3', '+ 2 3', 'SOMA 2 3', '  soma   2   3  ']) {
    const parsed = parseInput(input);
    assert.equal(parsed.type, 'operation', input);
    assert.equal(parsed.operation.id, 'addition', input);
    assert.deepEqual(parsed.operands, [2, 3], input);
  }
});

test('separador decimal por vírgula e números negativos são aceites', () => {
  assert.deepEqual(parseInput('soma 1,5 2').operands, [1.5, 2]);
  assert.deepEqual(parseInput('soma 0.25 -3').operands, [0.25, -3]);
  assert.deepEqual(parseInput('subtracao -0,5 -0,5').operands, [-0.5, -0.5]);
});

test('comando desconhecido é sinalizado com o token original', () => {
  const parsed = parseInput('potencia 2 3');

  assert.equal(parsed.type, 'unknown');
  assert.equal(parsed.command, 'potencia');
});

test('número de operandos errado é sinalizado', () => {
  const missing = parseInput('soma 2');
  assert.equal(missing.type, 'invalidArity');
  assert.equal(missing.expected, 2);
  assert.equal(missing.provided, 1);

  const extra = parseInput('divisao 1 2 3');
  assert.equal(extra.type, 'invalidArity');
  assert.equal(extra.provided, 3);
});

test('operando não numérico é sinalizado com o token original', () => {
  const parsed = parseInput('soma 2 abc');

  assert.equal(parsed.type, 'invalidOperand');
  assert.equal(parsed.operand, 'abc');
  assert.equal(parsed.operation.id, 'addition');
});

test('parseNumber aceita formatos suportados e rejeita o resto', () => {
  assert.equal(parseNumber('2'), 2);
  assert.equal(parseNumber('-2'), -2);
  assert.equal(parseNumber('+2.5'), 2.5);
  assert.equal(parseNumber('2,5'), 2.5);
  assert.equal(parseNumber(',5'), 0.5);

  for (const token of ['', 'abc', '2abc', 'NaN', 'Infinity', '1 2', '1.2.3', '--1', '1e3']) {
    assert.equal(parseNumber(token), null, token);
  }
});
